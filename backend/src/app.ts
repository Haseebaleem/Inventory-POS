import path from "node:path";
import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { api } from "./routes/index.js";
import { invalidateOnWrite } from "./utils/cache.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);

  // Images are loaded by the web app on another origin.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.clientOrigins.includes(origin)),
      exposedHeaders: ["Content-Disposition", "X-Cache"],
      maxAge: 600,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: "200kb" }));

  app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR), { maxAge: "365d", immutable: true, fallthrough: false }));

  app.use("/api/v1", apiLimiter, (_req, res, next) => {
    // Responses carry shop data: never stored by shared caches.
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });
  app.use("/api/v1", invalidateOnWrite, api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
