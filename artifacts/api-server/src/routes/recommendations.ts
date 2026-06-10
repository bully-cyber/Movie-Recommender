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

router.get("/recommend/content", async (req, res): Promise<void> => {
  const movie = req.query.movie as string;
  const n = req.query.n ?? "10";
  if (!movie) {
    res.status(400).json({ error: "movie param required" });
    return;
  }
  const { status, body } = await proxyToMl(
    `/recommend/content?movie=${encodeURIComponent(movie)}&n=${n}`
  );
  res.status(status).json(body);
});

router.get("/recommend/collaborative", async (req, res): Promise<void> => {
  const userId = req.query.user_id;
  const n = req.query.n ?? "10";
  if (!userId) {
    res.status(400).json({ error: "user_id param required" });
    return;
  }
  const { status, body } = await proxyToMl(
    `/recommend/collaborative?user_id=${userId}&n=${n}`
  );
  res.status(status).json(body);
});

router.get("/recommend/hybrid", async (req, res): Promise<void> => {
  const userId = req.query.user_id;
  const movie = req.query.movie as string;
  const n = req.query.n ?? "10";
  if (!userId || !movie) {
    res.status(400).json({ error: "user_id and movie params required" });
    return;
  }
  const { status, body } = await proxyToMl(
    `/recommend/hybrid?user_id=${userId}&movie=${encodeURIComponent(movie)}&n=${n}`
  );
  res.status(status).json(body);
});

router.get("/ml/status", async (req, res): Promise<void> => {
  const { status, body } = await proxyToMl("/ml/status");
  res.status(status).json(body);
});

export default router;
