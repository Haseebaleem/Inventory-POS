import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { closeRedis, connectRedis } from "./config/redis.js";

await connectRedis();
const server = createApp().listen(env.PORT, () => {
  logger.info(`Inventory-POS API on http://localhost:${env.PORT} (web: ${env.CLIENT_URL})`);
});

const shutdown = (signal: string) => {
  logger.info(`${signal}: shutting down`);
  server.close(async () => {
    await Promise.allSettled([prisma.$disconnect(), closeRedis()]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
