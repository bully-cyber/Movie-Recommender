"""TMDB API wrapper — fetches live movie metadata, posters, trailers."""
import os
import requests
from functools import lru_cache
from typing import Optional

TMDB_BASE = "https://api.themoviedb.org/3"
TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p"
POSTER_SIZE = "w500"
BACKDROP_SIZE = "w1280"

_api_key: Optional[str] = None


def get_api_key() -> str:
    global _api_key
    if _api_key is None:
        _api_key = os.environ.get("TMDB_API_KEY", "")
    return _api_key


def _get(path: str, params: dict = None) -> Optional[dict]:
    key = get_api_key()
    if not key:
        return None
    try:
        r = requests.get(
            f"{TMDB_BASE}{path}",
            params={"api_key": key, **(params or {})},
            timeout=5,
        )
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None


@lru_cache(maxsize=2000)
def search_tmdb(title: str) -> Optional[dict]:
    """Search TMDB for a movie by title, return first result."""
    data = _get("/search/movie", {"query": title, "include_adult": False})
    if data and data.get("results"):
        return data["results"][0]
    return None


@lru_cache(maxsize=2000)
def get_tmdb_movie(tmdb_id: int) -> Optional[dict]:
    """Get full TMDB movie details including credits."""
    movie = _get(f"/movie/{tmdb_id}", {"append_to_response": "credits,videos"})
    return movie


def enrich_movie(title: str, year: Optional[int] = None) -> dict:
    """Return TMDB metadata dict for a movie title. Returns empty dict on failure."""
    result = {}
    candidate = search_tmdb(title)
    if not candidate:
        return result

    tmdb_id = candidate.get("id")
    result["tmdb_id"] = tmdb_id

    poster_path = candidate.get("poster_path")
    backdrop_path = candidate.get("backdrop_path")
    result["poster_url"] = (
        f"{TMDB_IMAGE_BASE}/{POSTER_SIZE}{poster_path}" if poster_path else None
    )
    result["backdrop_url"] = (
        f"{TMDB_IMAGE_BASE}/{BACKDROP_SIZE}{backdrop_path}" if backdrop_path else None
    )
    result["overview"] = candidate.get("overview")

    # Full details for cast/director/trailer
    if tmdb_id:
        details = get_tmdb_movie(tmdb_id)
        if details:
            credits = details.get("credits", {})
            cast = [c["name"] for c in credits.get("cast", [])[:6]]
            crew = credits.get("crew", [])
            directors = [c["name"] for c in crew if c.get("job") == "Director"]
            result["cast"] = cast
            result["director"] = directors[0] if directors else None
            result["runtime"] = details.get("runtime")

            # Trailer
            videos = details.get("videos", {}).get("results", [])
            trailer = next(
                (v for v in videos if v.get("type") == "Trailer" and v.get("site") == "YouTube"),
                None,
            )
            if trailer:
                result["trailer_url"] = f"https://www.youtube.com/watch?v={trailer['key']}"

    return result
