import os from "node:os";
import path from "node:path";
import { resolveTestDatabaseUrl } from "./test-db-url.js";

// Before any app module loads, so config/env.ts sees these.
process.env.DATABASE_URL_MAIN = process.env.DATABASE_URL ?? "";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = resolveTestDatabaseUrl();
process.env.JWT_SECRET = "test-secret-that-is-definitely-longer-than-32-chars";
process.env.LOG_LEVEL = "error";
process.env.BCRYPT_ROUNDS = "4";
process.env.UPLOAD_DIR = path.join(os.tmpdir(), "inventory-pos-test-uploads");
process.env.REDIS_URL = "";
process.env.KV_URL = "";
process.env.BLOB_READ_WRITE_TOKEN = "";
process.env.DEMO_MODE = "false";
process.env.CRON_SECRET = "cron-secret-for-tests-only";
