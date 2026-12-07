import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { env } from "../config/env.js";
import { refreshDemo } from "../services/demo.service.js";
import { invalidateCache } from "../utils/cache.js";
import { AppError } from "../utils/errors.js";

/** Scheduled jobs (Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`). */
const r = Router();
r.use((req, _res, next) => {
  const want = env.CRON_SECRET;
  const got = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
  if (!want || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return next(AppError.notFound());
  next();
});
r.get("/demo-refresh", async (_req, res) => {
  if (!env.DEMO_MODE) throw AppError.badRequest("DEMO_MODE is off");
  const result = await refreshDemo();
  await invalidateCache();
  res.json({ ok: true, ...result });
});
export default r;
