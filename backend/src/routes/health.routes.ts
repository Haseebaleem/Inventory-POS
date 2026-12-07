import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { redisStatus } from "../config/redis.js";

const r = Router();
r.get("/", async (_req, res) => {
  const t0 = performance.now();
  const db = await prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false);
  const dbMs = Math.round(performance.now() - t0);
  const redis = await redisStatus();
  res.status(db ? 200 : 503).json({ status: db ? "ok" : "degraded", db: { ok: db, latencyMs: dbMs }, redis, time: new Date().toISOString() });
});
export default r;
