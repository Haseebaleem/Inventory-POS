import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 reads the datasource URL and the seed command from here.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct connection: Neon on Vercel gives it as DATABASE_URL_UNPOOLED.
    // The placeholder keeps `prisma generate` working without a database (CI, postinstall).
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "postgresql://localhost:5432/placeholder",
  },
});
