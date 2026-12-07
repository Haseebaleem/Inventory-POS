import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

/** "" (copied straight from .env.example) counts as unset. */
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const flag = (fallback: boolean) =>
  z.preprocess((v) => {
    const c = blank(v);
    return c === undefined ? fallback : String(c).toLowerCase() === "true";
  }, z.boolean());

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("12h"),
  /** Allowed browser origins, comma separated. */
  CLIENT_URL: z.string().default("http://localhost:3000"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_API_MAX: z.coerce.number().int().positive().default(600),
  UPLOAD_DIR: z.string().default("./uploads"),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  /** Redis for the response cache; Upstash on Vercel provides KV_URL. Empty: in-process cache. */
  REDIS_URL: z.preprocess((v) => blank(v) ?? blank(process.env.KV_URL), z.string().url().optional()),
  CACHE_ENABLED: flag(process.env.NODE_ENV !== "test"),
  /**
   * Public demo: demo accounts cannot be suspended, deleted or have their password changed,
   * and the nightly job puts the demo shop back in shape.
   */
  DEMO_MODE: flag(false),
  /** Bearer secret for /api/v1/internal/* (Vercel Cron). Empty: those routes are off. */
  CRON_SECRET: z.preprocess(blank, z.string().min(16).optional()),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables");
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === "production",
  isTest: parsed.data.NODE_ENV === "test",
  clientOrigins: parsed.data.CLIENT_URL.split(",").map((s) => s.trim()).filter(Boolean),
};
