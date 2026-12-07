import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";

// Prisma 7 talks to Postgres through node-postgres. Serverless instances keep few connections.
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10 });

export const prisma = new PrismaClient({
  adapter,
  // Errors are thrown to the caller and logged by the error handler; Prisma itself only warns.
  log: env.LOG_LEVEL === "debug" ? ["query", "warn", "error"] : ["warn"],
});
