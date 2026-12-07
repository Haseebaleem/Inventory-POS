import { execSync } from "node:child_process";
import path from "node:path";
import { resolveTestDatabaseUrl } from "./test-db-url.js";

/** Applies migrations to the test database once. Each file wipes the tables itself. */
export default function globalSetup() {
  execSync("npx prisma migrate deploy", {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, DATABASE_URL: resolveTestDatabaseUrl(), DATABASE_URL_UNPOOLED: "", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
    stdio: "pipe",
  });
}
