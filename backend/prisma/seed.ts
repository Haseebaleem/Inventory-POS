import { prisma } from "../src/config/prisma.js";
import { closeRedis } from "../src/config/redis.js";
import { DEMO_ACCOUNTS, seedDemo } from "../src/services/demo.service.js";

/** Idempotent: demo shop, accounts and 45 days of sales. Safe to run on every deploy. */
try {
  await seedDemo();
  console.log("Demo sign-ins:");
  for (const a of DEMO_ACCOUNTS) console.log(`  ${a.role.padEnd(7)} ${a.email} / ${a.password}`);
} finally {
  await prisma.$disconnect();
  await closeRedis();
}
