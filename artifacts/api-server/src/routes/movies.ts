import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const ML_BASE = `http://localhost:${process.env.ML_PORT ?? "5001"}`;

async function proxyToMl(path: string): Promise<{ status: number; body: unknown }> {
  const { default: fetch } = await import("node-fetch");
  try {
    const res = await fetch(`${ML_BASE}${path}`);
    const body = await res.json();
    return { status: res.status, body };
  } catch (err) {
    logger.error({ err, path }, "ML proxy error");
    throw err;
  }
}

router.get("/movies/search", async (req, res): Promise<void> => {
  const q = req.query.q as string;
  const n = req.query.n ?? "10";
  if (!q) {
    res.status(400).json({ error: "q param required" });
    return;
  }
  const { status, body } = await proxyToMl(`/movies/search?q=${encodeURIComponent(q)}&n=${n}`);
  res.status(status).json(body);
});

router.get("/movies/trending", async (req, res): Promise<void> => {
  const n = req.query.n ?? "20";
  const { status, body } = await proxyToMl(`/movies/trending?n=${n}`);
  res.status(status).json(body);
});

router.get("/movies/:movieId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.movieId) ? req.params.movieId[0] : req.params.movieId;
  const movieId = parseInt(raw, 10);
  if (isNaN(movieId)) {
    res.status(400).json({ error: "Invalid movieId" });
    return;
  }
  const { status, body } = await proxyToMl(`/movies/${movieId}`);
  res.status(status).json(body);
});

export default router;
