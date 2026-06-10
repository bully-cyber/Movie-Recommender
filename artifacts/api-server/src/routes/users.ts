import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const ML_BASE = `http://localhost:${process.env.ML_PORT ?? "5001"}`;

async function proxyToMl(
  path: string,
  options?: { method?: string; body?: unknown }
): Promise<{ status: number; body: unknown }> {
  const { default: fetch } = await import("node-fetch");
  try {
    const init: Parameters<typeof fetch>[1] = {
      method: options?.method ?? "GET",
    };
    if (options?.body) {
      init.headers = { "content-type": "application/json" };
      init.body = JSON.stringify(options.body);
    }
    const res = await fetch(`${ML_BASE}${path}`, init);
    const body = await res.json();
    return { status: res.status, body };
  } catch (err) {
    logger.error({ err, path }, "ML proxy error");
    throw err;
  }
}

router.get("/users/:userId/history", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  const { status, body } = await proxyToMl(`/users/${userId}/history`);
  res.status(status).json(body);
});

router.get("/users/:userId/stats", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  const { status, body } = await proxyToMl(`/users/${userId}/stats`);
  res.status(status).json(body);
});

router.post("/rate", async (req, res): Promise<void> => {
  const body = req.body;
  const { status, body: respBody } = await proxyToMl("/rate", {
    method: "POST",
    body,
  });
  res.status(status).json(respBody);
});

export default router;
