"""All ML recommendation logic — content-based, collaborative, and hybrid."""
import os
import re
import threading
import time
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from surprise import SVD, Dataset, Reader
from surprise.model_selection import train_test_split

DATA_DIR = Path(__file__).parent / "data" / "ml-100k"


def _parse_year(title: str) -> tuple[str, Optional[int]]:
    """Extract year from title like 'Toy Story (1995)' → ('Toy Story', 1995)."""
    m = re.search(r"\((\d{4})\)\s*$", title)
    if m:
        year = int(m.group(1))
        clean = title[: m.start()].strip()
        return clean, year
    return title.strip(), None


class MovieRecommender:
    def __init__(self):
        self._lock = threading.Lock()
        self.movies_df: Optional[pd.DataFrame] = None
        self.ratings_df: Optional[pd.DataFrame] = None
        self.tfidf_matrix = None
        self.tfidf_vectorizer: Optional[TfidfVectorizer] = None
        self.cosine_sim = None
        self.svd_model: Optional[SVD] = None
        self.user_ratings: dict[int, dict[int, float]] = {}  # user_id -> {movie_id: rating}
        self.content_model_ready = False
        self.collaborative_model_ready = False
        self.total_movies = 0
        self.total_ratings = 0
        self.total_users = 0
        self.last_trained_at: Optional[str] = None
        self._title_to_id: dict[str, int] = {}

    def load_data(self):
        """Load MovieLens 100K dataset."""
        # u.item: movie info (pipe-separated)
        item_cols = [
            "movie_id", "title", "release_date", "video_release_date",
            "imdb_url", "unknown", "action", "adventure", "animation",
            "childrens", "comedy", "crime", "documentary", "drama",
            "fantasy", "film_noir", "horror", "musical", "mystery",
            "romance", "sci_fi", "thriller", "war", "western",
        ]
        genre_cols = item_cols[5:]

        movies = pd.read_csv(
            DATA_DIR / "u.item",
            sep="|",
            names=item_cols,
            encoding="latin-1",
        )

        # Parse title + year
        parsed = movies["title"].apply(_parse_year)
        movies["clean_title"] = [p[0] for p in parsed]
        movies["year"] = [p[1] for p in parsed]

        # Genre list from one-hot columns
        movies["genres"] = movies.apply(
            lambda row: [
                g.replace("_", "-").title()
                for g in genre_cols
                if row[g] == 1
            ],
            axis=1,
        )

        # Ratings
        ratings = pd.read_csv(
            DATA_DIR / "u.data",
            sep="\t",
            names=["user_id", "movie_id", "rating", "timestamp"],
        )

        # Avg rating per movie
        avg_ratings = ratings.groupby("movie_id")["rating"].mean().reset_index()
        avg_ratings.columns = ["movie_id", "avg_rating"]
        rating_counts = ratings.groupby("movie_id")["rating"].count().reset_index()
        rating_counts.columns = ["movie_id", "rating_count"]

        movies = movies.merge(avg_ratings, on="movie_id", how="left")
        movies = movies.merge(rating_counts, on="movie_id", how="left")
        movies["avg_rating"] = movies["avg_rating"].round(2)
        movies["rating_count"] = movies["rating_count"].fillna(0).astype(int)

        self.movies_df = movies
        self.ratings_df = ratings

        # Build fast lookup: lowercase title → movie_id
        self._title_to_id = {
            t.lower(): mid
            for t, mid in zip(movies["clean_title"], movies["movie_id"])
        }

        self.total_movies = len(movies)
        self.total_ratings = len(ratings)
        self.total_users = ratings["user_id"].nunique()

        # Build in-memory user ratings cache from dataset
        for _, row in ratings.iterrows():
            uid = int(row["user_id"])
            mid = int(row["movie_id"])
            r = float(row["rating"])
            if uid not in self.user_ratings:
                self.user_ratings[uid] = {}
            self.user_ratings[uid][mid] = r

    def build_content_model(self):
        """Build TF-IDF content similarity matrix."""
        df = self.movies_df.copy()

        def make_soup(row):
            genres_str = " ".join(row["genres"]).lower()
            title_str = row["clean_title"].lower()
            return f"{title_str} {genres_str}"

        df["soup"] = df.apply(make_soup, axis=1)

        tfidf = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        matrix = tfidf.fit_transform(df["soup"])
        sim = cosine_similarity(matrix, matrix)

        self.tfidf_vectorizer = tfidf
        self.tfidf_matrix = matrix
        self.cosine_sim = sim
        self.content_model_ready = True

    def train_svd(self):
        """Train SVD collaborative filtering model."""
        reader = Reader(rating_scale=(1, 5))
        data = Dataset.load_from_df(
            self.ratings_df[["user_id", "movie_id", "rating"]], reader
        )
        trainset, _ = train_test_split(data, test_size=0.1, random_state=42)
        svd = SVD(n_factors=100, n_epochs=20, random_state=42)
        svd.fit(trainset)
        self.svd_model = svd
        self.collaborative_model_ready = True
        self.last_trained_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    def _movie_row(self, movie_id: int) -> Optional[pd.Series]:
        rows = self.movies_df[self.movies_df["movie_id"] == movie_id]
        return rows.iloc[0] if len(rows) > 0 else None

    def _movie_index(self, movie_id: int) -> Optional[int]:
        rows = self.movies_df[self.movies_df["movie_id"] == movie_id]
        if len(rows) == 0:
            return None
        return rows.index[0]

    def search_movies(self, query: str, n: int = 10) -> list[dict]:
        """Search movies by title prefix/substring."""
        q = query.lower().strip()
        df = self.movies_df
        mask = df["clean_title"].str.lower().str.contains(re.escape(q), na=False)
        results = df[mask].head(n)
        return [self._row_to_summary(r) for _, r in results.iterrows()]

    def get_trending(self, n: int = 20) -> list[dict]:
        """Top movies by average rating weighted by count."""
        df = self.movies_df.copy()
        # Bayesian average: (v/(v+m)) * R + (m/(v+m)) * C
        C = df["avg_rating"].mean()
        m = df["rating_count"].quantile(0.7)
        df["score"] = (
            (df["rating_count"] / (df["rating_count"] + m)) * df["avg_rating"]
            + (m / (df["rating_count"] + m)) * C
        )
        top = df.nlargest(n, "score")
        return [self._row_to_summary(r) for _, r in top.iterrows()]

    def get_movie_detail(self, movie_id: int) -> Optional[dict]:
        row = self._movie_row(movie_id)
        if row is None:
            return None
        return self._row_to_detail(row)

    def find_movie_id_by_title(self, title: str) -> Optional[int]:
        """Find best matching movie_id for a title string."""
        q = title.lower().strip()
        # Exact match
        if q in self._title_to_id:
            return self._title_to_id[q]
        # Partial match
        for t, mid in self._title_to_id.items():
            if q in t:
                return mid
        return None

    def content_recommendations(
        self, movie_title: str, n: int = 10, exclude_ids: set = None
    ) -> list[dict]:
        """Top-n content-based recommendations for a given title."""
        if not self.content_model_ready:
            return []
        movie_id = self.find_movie_id_by_title(movie_title)
        if movie_id is None:
            return []
        idx = self._movie_index(movie_id)
        if idx is None:
            return []

        sim_scores = list(enumerate(self.cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        sim_scores = [s for s in sim_scores if s[0] != idx]

        results = []
        seed_row = self._movie_row(movie_id)
        seed_genres = set(seed_row["genres"]) if seed_row is not None else set()

        for df_idx, score in sim_scores:
            if len(results) >= n:
                break
            row = self.movies_df.iloc[df_idx]
            mid = int(row["movie_id"])
            if exclude_ids and mid in exclude_ids:
                continue
            shared = set(row["genres"]) & seed_genres
            if shared:
                reason = f"Shares {', '.join(list(shared)[:2])} genre with {seed_row['clean_title']}"
            else:
                reason = f"Similar content profile to {seed_row['clean_title']}"
            results.append({
                **self._row_to_summary(row),
                "score": round(float(score), 4),
                "predicted_rating": None,
                "reason": reason,
            })
        return results

    def collaborative_recommendations(
        self, user_id: int, n: int = 10, exclude_ids: set = None
    ) -> list[dict]:
        """Top-n SVD-based personalized recommendations for a user."""
        if not self.collaborative_model_ready:
            return []
        rated = set(self.user_ratings.get(user_id, {}).keys())
        if exclude_ids:
            rated |= exclude_ids

        all_movie_ids = self.movies_df["movie_id"].tolist()
        unrated = [mid for mid in all_movie_ids if mid not in rated]

        predictions = []
        for mid in unrated:
            pred = self.svd_model.predict(user_id, mid)
            predictions.append((mid, pred.est))

        predictions.sort(key=lambda x: x[1], reverse=True)
        top = predictions[:n]

        results = []
        for mid, est in top:
            row = self._movie_row(mid)
            if row is None:
                continue
            results.append({
                **self._row_to_summary(row),
                "score": round(est / 5.0, 4),
                "predicted_rating": round(est, 2),
                "reason": f"Predicted {round(est, 1)}/5 based on your taste profile",
            })
        return results

    def hybrid_recommendations(
        self, user_id: int, movie_title: str, n: int = 10, alpha: float = 0.5
    ) -> list[dict]:
        """Weighted blend: alpha * content + (1-alpha) * collaborative."""
        if not self.content_model_ready or not self.collaborative_model_ready:
            return []

        movie_id = self.find_movie_id_by_title(movie_title)

        # Get large candidate pools
        content_recs = self.content_recommendations(movie_title, n=50)
        collab_recs = self.collaborative_recommendations(user_id, n=50)

        content_map = {r["movieId"]: r for r in content_recs}
        collab_map = {r["movieId"]: r for r in collab_recs}

        all_ids = set(content_map) | set(collab_map)
        scored = []
        for mid in all_ids:
            c_score = content_map[mid]["score"] if mid in content_map else 0.0
            k_score = collab_map[mid]["score"] if mid in collab_map else 0.0
            hybrid = alpha * c_score + (1 - alpha) * k_score
            predicted = None
            if mid in collab_map:
                predicted = collab_map[mid].get("predicted_rating")

            seed_row = self._movie_row(movie_id) if movie_id else None
            seed_title = seed_row["clean_title"] if seed_row is not None else movie_title
            if mid in content_map and mid in collab_map:
                reason = f"Great match for your taste and similar to {seed_title}"
            elif mid in content_map:
                reason = f"Very similar to {seed_title}"
            else:
                reason = f"Highly rated by users with similar taste"

            row = self._movie_row(mid)
            if row is not None:
                scored.append({
                    **self._row_to_summary(row),
                    "score": round(hybrid, 4),
                    "predicted_rating": predicted,
                    "reason": reason,
                })

        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:n]

    def get_user_history(self, user_id: int) -> list[dict]:
        """Return all movies rated by a user."""
        user_map = self.user_ratings.get(user_id, {})
        result = []
        for mid, rating in sorted(user_map.items(), key=lambda x: x[1], reverse=True):
            row = self._movie_row(mid)
            if row is not None:
                result.append({
                    **self._row_to_summary(row),
                    "rating": rating,
                })
        return result

    def get_user_stats(self, user_id: int) -> dict:
        """Compute stats for a user."""
        user_map = self.user_ratings.get(user_id, {})
        if not user_map:
            return {
                "userId": user_id,
                "totalRatings": 0,
                "avgRating": None,
                "topGenres": [],
            }
        ratings_vals = list(user_map.values())
        avg = round(sum(ratings_vals) / len(ratings_vals), 2)

        genre_counts: dict[str, int] = {}
        for mid in user_map:
            row = self._movie_row(mid)
            if row is not None:
                for g in row["genres"]:
                    genre_counts[g] = genre_counts.get(g, 0) + 1

        top_genres = sorted(
            [{"genre": g, "count": c} for g, c in genre_counts.items()],
            key=lambda x: x["count"],
            reverse=True,
        )[:8]

        return {
            "userId": user_id,
            "totalRatings": len(user_map),
            "avgRating": avg,
            "topGenres": top_genres,
        }

    def add_rating(self, user_id: int, movie_id: int, rating: float):
        """Add or update a user rating in the in-memory store."""
        with self._lock:
            if user_id not in self.user_ratings:
                self.user_ratings[user_id] = {}
            self.user_ratings[user_id][movie_id] = rating
            self.total_ratings += 1

    # ─── serialisation helpers ────────────────────────────────────────────────

    def _row_to_summary(self, row: pd.Series) -> dict:
        from tmdb_client import enrich_movie
        enrich = enrich_movie(row["clean_title"], row.get("year"))
        return {
            "movieId": int(row["movie_id"]),
            "title": str(row["clean_title"]),
            "year": int(row["year"]) if pd.notna(row.get("year")) else None,
            "genres": list(row["genres"]),
            "avgRating": float(row["avg_rating"]) if pd.notna(row.get("avg_rating")) else None,
            "posterUrl": enrich.get("poster_url"),
            "tmdbId": enrich.get("tmdb_id"),
        }

    def _row_to_detail(self, row: pd.Series) -> dict:
        from tmdb_client import enrich_movie
        enrich = enrich_movie(row["clean_title"], row.get("year"))
        return {
            "movieId": int(row["movie_id"]),
            "title": str(row["clean_title"]),
            "year": int(row["year"]) if pd.notna(row.get("year")) else None,
            "genres": list(row["genres"]),
            "avgRating": float(row["avg_rating"]) if pd.notna(row.get("avg_rating")) else None,
            "totalRatings": int(row.get("rating_count", 0)),
            "posterUrl": enrich.get("poster_url"),
            "backdropUrl": enrich.get("backdrop_url"),
            "overview": enrich.get("overview"),
            "tmdbId": enrich.get("tmdb_id"),
            "cast": enrich.get("cast", []),
            "director": enrich.get("director"),
            "trailerUrl": enrich.get("trailer_url"),
            "runtime": enrich.get("runtime"),
        }
