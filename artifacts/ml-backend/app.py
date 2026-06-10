"""FastAPI/Flask ML service — recommendation engines + TMDB integration."""
import os
import sys
import threading
import time
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

# Ensure local imports work
sys.path.insert(0, str(Path(__file__).parent))

from download_data import download_movielens
from recommender import MovieRecommender

app = Flask(__name__)
CORS(app)

recommender = MovieRecommender()
_startup_done = threading.Event()


def _startup():
    """Download data + train models in background thread."""
    try:
        download_movielens()
        recommender.load_data()
        recommender.build_content_model()
        recommender.train_svd()
        print("ML backend ready.")
    except Exception as e:
        print(f"Startup error: {e}", flush=True)
    finally:
        _startup_done.set()


# Start training in background so the server comes up immediately
threading.Thread(target=_startup, daemon=True).start()


# ─── Health ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return jsonify({"status": "ok"})


# ─── ML Status ───────────────────────────────────────────────────────────────

@app.get("/ml/status")
def ml_status():
    return jsonify({
        "contentModelReady": recommender.content_model_ready,
        "collaborativeModelReady": recommender.collaborative_model_ready,
        "totalMovies": recommender.total_movies,
        "totalRatings": recommender.total_ratings,
        "totalUsers": recommender.total_users,
        "lastTrainedAt": recommender.last_trained_at,
        "datasetName": "MovieLens 100K",
    })


# ─── Movies ──────────────────────────────────────────────────────────────────

@app.get("/movies/search")
def search_movies():
    q = request.args.get("q", "").strip()
    n = int(request.args.get("n", 10))
    if not q:
        return jsonify([])
    if recommender.movies_df is None:
        return jsonify([])
    results = recommender.search_movies(q, n)
    return jsonify(results)


@app.get("/movies/trending")
def trending_movies():
    n = int(request.args.get("n", 20))
    if recommender.movies_df is None:
        return jsonify([])
    return jsonify(recommender.get_trending(n))


@app.get("/movies/<int:movie_id>")
def get_movie(movie_id: int):
    if recommender.movies_df is None:
        return jsonify({"error": "Models loading"}), 503
    detail = recommender.get_movie_detail(movie_id)
    if detail is None:
        return jsonify({"error": "Movie not found"}), 404
    return jsonify(detail)


# ─── Recommendations ─────────────────────────────────────────────────────────

@app.get("/recommend/content")
def recommend_content():
    movie = request.args.get("movie", "").strip()
    n = int(request.args.get("n", 10))
    if not movie:
        return jsonify({"error": "movie param required"}), 400
    if not recommender.content_model_ready:
        return jsonify({"error": "Content model not ready yet"}), 503

    recs = recommender.content_recommendations(movie, n)
    if not recs and recommender.find_movie_id_by_title(movie) is None:
        return jsonify({"error": "Movie not found"}), 404

    return jsonify({
        "movies": recs,
        "modelType": "content",
        "seedTitle": movie,
        "userId": None,
    })


@app.get("/recommend/collaborative")
def recommend_collaborative():
    user_id = request.args.get("user_id")
    if user_id is None:
        return jsonify({"error": "user_id param required"}), 400
    user_id = int(user_id)
    n = int(request.args.get("n", 10))
    if not recommender.collaborative_model_ready:
        return jsonify({"error": "Collaborative model not ready yet"}), 503

    recs = recommender.collaborative_recommendations(user_id, n)
    return jsonify({
        "movies": recs,
        "modelType": "collaborative",
        "seedTitle": None,
        "userId": user_id,
    })


@app.get("/recommend/hybrid")
def recommend_hybrid():
    user_id = request.args.get("user_id")
    movie = request.args.get("movie", "").strip()
    if user_id is None or not movie:
        return jsonify({"error": "user_id and movie params required"}), 400
    user_id = int(user_id)
    n = int(request.args.get("n", 10))
    if not recommender.content_model_ready or not recommender.collaborative_model_ready:
        return jsonify({"error": "Models not ready yet"}), 503

    recs = recommender.hybrid_recommendations(user_id, movie, n)
    return jsonify({
        "movies": recs,
        "modelType": "hybrid",
        "seedTitle": movie,
        "userId": user_id,
    })


# ─── Ratings ─────────────────────────────────────────────────────────────────

@app.post("/rate")
def rate_movie():
    body = request.get_json(force=True) or {}
    user_id = body.get("userId") or body.get("user_id")
    movie_id = body.get("movieId") or body.get("movie_id")
    rating = body.get("rating")

    if user_id is None or movie_id is None or rating is None:
        return jsonify({"error": "userId, movieId, rating required"}), 400

    rating = float(rating)
    if rating < 1 or rating > 5:
        return jsonify({"error": "rating must be 1-5"}), 400

    recommender.add_rating(int(user_id), int(movie_id), rating)
    return jsonify({
        "userId": int(user_id),
        "movieId": int(movie_id),
        "rating": rating,
        "message": "Rating saved",
    })


# ─── Users ───────────────────────────────────────────────────────────────────

@app.get("/users/<int:user_id>/history")
def user_history(user_id: int):
    if recommender.movies_df is None:
        return jsonify({"userId": user_id, "ratings": [], "totalRatings": 0})
    history = recommender.get_user_history(user_id)
    return jsonify({
        "userId": user_id,
        "ratings": history,
        "totalRatings": len(history),
    })


@app.get("/users/<int:user_id>/stats")
def user_stats(user_id: int):
    if recommender.movies_df is None:
        return jsonify({"userId": user_id, "totalRatings": 0, "avgRating": None, "topGenres": []})
    return jsonify(recommender.get_user_stats(user_id))


if __name__ == "__main__":
    port = int(os.environ.get("ML_PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=False)
