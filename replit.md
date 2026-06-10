# Cinematheque — Movie Recommendation System

An AI-powered movie discovery app that recommends films using three ML engines: content-based filtering, collaborative filtering (SVD), and a hybrid blend of both.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the Node.js API server (port 5000)
- `cd artifacts/ml-backend && ML_PORT=8000 python app.py` — run the Python ML backend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `TMDB_API_KEY` — for movie posters, metadata, and trailers
- Required env: `ML_PORT=8000` — port for the Python ML service

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (Node.js proxy layer at `/api`)
- ML Backend: Python 3.11, Flask, scikit-surprise (SVD), scikit-learn (TF-IDF), pandas
- Data: MovieLens 100K dataset (auto-downloaded on first run)
- Live metadata: TMDB API (posters, cast, trailers, overview)
- Frontend: React + Vite, wouter, TanStack Query, Tailwind CSS
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas for the server
- `artifacts/api-server/src/routes/` — Express route handlers (proxy to Python ML)
- `artifacts/ml-backend/` — Python ML service (recommender.py, tmdb_client.py, app.py)
- `artifacts/ml-backend/data/ml-100k/` — MovieLens 100K dataset (auto-downloaded)
- `artifacts/movie-recommender/src/` — React frontend

## Architecture decisions

- Node.js API server acts as a thin proxy to the Python ML backend — all ML logic lives in Python, all API contracts are defined in OpenAPI/TypeScript.
- Python ML service starts Flask immediately and trains models in a background thread — the server is available while training so the UI can show progress.
- TMDB enrichment uses `lru_cache` per-process — posters and metadata are fetched once and cached for the server's lifetime.
- numpy is pinned to `<2` because scikit-surprise's Cython extensions were compiled against NumPy 1.x.
- ML_PORT is set to 8000 (the only supported backend port besides 5000 for the main API).

## Product

- **Home page**: Trending movies carousel + three recommendation modes (For You / Similar Movies / Deep Match)
- **Movie detail page**: Full metadata, poster, backdrop, cast, director, trailer link, star rating widget, "Movies Like This" and "Users Who Liked This Also Liked" sections
- **User profile page**: Rated movies grid, stats (total ratings, avg rating, top genres)
- **Autocomplete search**: Live movie search as you type
- **"Why recommended?" tooltips**: Hover any recommendation card to see the explainability reason

## Gotchas

- Always run the ML backend workflow before the API server — the Node proxy will error if port 8000 is unreachable.
- numpy must stay pinned to `<2` in requirements.txt — scikit-surprise breaks on numpy 2.x.
- TMDB API calls are cached per process run. Cold start fetches posters on first request per movie.
- MovieLens data auto-downloads (~5MB zip) on first ML backend startup into `artifacts/ml-backend/data/`.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
