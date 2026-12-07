import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { invalidateCache } from "../src/utils/cache.js";
import { env } from "../src/config/env.js";
import { api, bearer, login, PASSWORDS, resetDb, seedFixtures } from "./helpers.js";

let fx: Awaited<ReturnType<typeof seedFixtures>>;
let owner: string;
beforeAll(async () => {
  await resetDb();
  fx = await seedFixtures();
  owner = await login("owner@test.local", PASSWORDS.owner);
});
afterAll(() => prisma.$disconnect());

describe("contact form and inbox", () => {
  it("stores a message and shows it to the owner", async () => {
    const res = await api().post("/api/v1/public/contact").send({ name: "Hamza", email: "hamza@shop.pk", topic: "demo", message: "Can I get a demo for my 3 shops?" });
    expect(res.status).toBe(201);
    const inbox = await api().get("/api/v1/admin/inquiries").set(bearer(owner));
    expect(inbox.body.unread).toBe(1);
    const id = inbox.body.items[0].id;
    expect((await api().patch(`/api/v1/admin/inquiries/${id}`).set(bearer(owner)).send({ status: "ARCHIVED" })).body.inquiry.status).toBe("ARCHIVED");
    expect((await api().get("/api/v1/admin/inquiries").set(bearer(owner))).body.total).toBe(0);
  });

  it("validates, and silently drops honeypot posts", async () => {
    expect((await api().post("/api/v1/public/contact").send({ name: "A", email: "bad", message: "short" })).status).toBe(422);
    const bot = await api().post("/api/v1/public/contact").send({ name: "Bot", email: "bot@x.com", message: "Buy cheap things now!!", website: "spam.example" });
    expect(bot.status).toBe(422); // website must be empty
    expect(await prisma.inquiry.count()).toBe(1);
  });

  it("hides demo accounts unless DEMO_MODE is on", async () => {
    const res = await api().get("/api/v1/public/demo-accounts");
    expect(res.body).toEqual({ enabled: false, accounts: [] });
  });
});

describe("response cache", () => {
  it("serves repeat reads from the cache and drops it after a sale", async () => {
    env.CACHE_ENABLED = true;
    await invalidateCache();
    const cashier = await login("cashier@test.local", PASSWORDS.cashier);
    const first = await api().get("/api/v1/admin/reports/dashboard").set(bearer(owner));
    const second = await api().get("/api/v1/admin/reports/dashboard").set(bearer(owner));
    expect(first.headers["x-cache"]).toBe("MISS");
    expect(second.headers["x-cache"]).toBe("HIT");
    await api().post("/api/v1/pos/sales").set(bearer(cashier)).send({ items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const third = await api().get("/api/v1/admin/reports/dashboard").set(bearer(owner));
    expect(third.headers["x-cache"]).toBe("MISS");
    expect(third.body.today.sales).toBe(first.body.today.sales + 1);
    env.CACHE_ENABLED = false;
  });

  it("never serves a cashier a cached owner response", async () => {
    env.CACHE_ENABLED = true;
    const cashier = await login("cashier@test.local", PASSWORDS.cashier);
    await api().get("/api/v1/admin/reports/dashboard").set(bearer(owner));
    expect((await api().get("/api/v1/admin/reports/dashboard").set(bearer(cashier))).status).toBe(403);
    env.CACHE_ENABLED = false;
  });
});

describe("internal jobs", () => {
  it("are hidden without the cron secret", async () => {
    expect((await api().get("/api/v1/internal/demo-refresh")).status).toBe(404);
    expect((await api().get("/api/v1/internal/demo-refresh").set({ Authorization: "Bearer wrong-secret-of-same-len" })).status).toBe(404);
  });
});

describe("health", () => {
  it("reports the database", async () => {
    const res = await api().get("/api/v1/health");
    expect(res.body.db.ok).toBe(true);
  });
});
