import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const body = (message: string) => ({ error: { code: "RATE_LIMITED", message } });

/** Separate counters per route group, so one cannot lock the other out. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : env.RATE_LIMIT_AUTH_MAX,
  // Successful sign-ins do not count: a busy shop's cashiers share one IP.
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: body("Too many sign-in attempts. Try again in 15 minutes."),
});

export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.isTest ? 1000 : 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: body("Too many messages. Please try again later."),
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 100_000 : env.RATE_LIMIT_API_MAX,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: body("Too many requests. Slow down a little."),
});
