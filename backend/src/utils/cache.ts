import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../config/env.js";
import { getRedis, markDown } from "../config/redis.js";

/**
 * Response cache for reads that are the same for every user who may see them (owner reports,
 * the product catalogue, POS search). Keys carry a data version: every successful write bumps it
 * (see `invalidateOnWrite`), so a sale or stock change is visible on the very next read. TTLs are
 * only a safety net. Redis when REDIS_URL works, otherwise a small in-process LRU.
 */
const VERSION_KEY = "data:version";
const MAX_LOCAL = 400;
const local = new Map<string, { body: string; expires: number }>();
let localVersion = 0;

const localGet = (key: string) => {
  const hit = local.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) {
    local.delete(key);
    return null;
  }
  local.delete(key);
  local.set(key, hit);
  return hit.body;
};
const localSet = (key: string, body: string, ttl: number) => {
  if (local.size >= MAX_LOCAL) local.delete(local.keys().next().value!);
  local.set(key, { body, expires: Date.now() + ttl * 1000 });
};

export const invalidateCache = async () => {
  localVersion += 1;
  local.clear();
  const r = getRedis();
  if (!r) return;
  try {
    await r.incr(VERSION_KEY);
  } catch (err) {
    markDown(err);
  }
};

/** Cache a GET's 200 JSON for `ttl` seconds. `scope` splits keys that differ per role. */
export const cached =
  (ttl: number, scope = "all"): RequestHandler =>
  async (req: Request, res: Response, next: NextFunction) => {
    if (!env.CACHE_ENABLED || req.method !== "GET") return next();
    let r = getRedis();
    let version = `l${localVersion}`;
    if (r) {
      try {
        version = (await r.get(VERSION_KEY)) ?? "0";
      } catch (err) {
        markDown(err);
        r = null;
      }
    }
    const key = `c:${version}:${scope}:${req.originalUrl}`;
    let body: string | null = null;
    if (r) {
      try {
        body = await r.get(key);
      } catch (err) {
        markDown(err);
      }
    } else body = localGet(key);

    if (body !== null) {
      res.setHeader("X-Cache", "HIT");
      res.type("application/json").send(body);
      return;
    }
    res.setHeader("X-Cache", "MISS");
    const json = res.json.bind(res);
    res.json = (payload: unknown) => {
      if (res.statusCode === 200) {
        const s = JSON.stringify(payload);
        if (r) r.set(key, s, "EX", ttl).catch(markDown);
        else localSet(key, s, ttl);
      }
      return json(payload);
    };
    next();
  };

/** Writes that never change cached data. */
const NO_EFFECT = /^\/(auth|public|internal)(\/|$)|^\/admin\/inquiries(\/|$)/;

/** After any successful write, bump the version before the response is flushed. */
export const invalidateOnWrite: RequestHandler = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || NO_EFFECT.test(req.path)) return next();
  const end = res.end.bind(res) as (...args: unknown[]) => Response;
  res.end = ((...args: unknown[]) => {
    if (res.statusCode < 400) void invalidateCache();
    return end(...args);
  }) as Response["end"];
  next();
};
