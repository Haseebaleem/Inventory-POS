import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { api, bearer, login, PASSWORDS, resetDb, seedFixtures } from "./helpers.js";

let fx: Awaited<ReturnType<typeof seedFixtures>>;
let owner: string;
beforeAll(async () => {
  await resetDb();
  fx = await seedFixtures();
  owner = await login("owner@test.local", PASSWORDS.owner);
  const cashier = await login("cashier@test.local", PASSWORDS.cashier);
  // 2 x Cola (100, cost 60) with 10% off, then 1 x Juice (200, cost 130) refunded.
  await api().post("/api/v1/pos/sales").set(bearer(cashier)).send({ items: [{ productId: fx.productA.id, quantity: 2 }], paymentMethod: "CASH", discount: { type: "PERCENT", value: 10 } });
  const r = await api().post("/api/v1/pos/sales").set(bearer(cashier)).send({ items: [{ productId: fx.productB.id, quantity: 1 }], paymentMethod: "CARD" });
  await api().post(`/api/v1/pos/sales/${r.body.sale.id}/refund`).set(bearer(owner)).send({ reason: "Test refund" });
});
afterAll(() => prisma.$disconnect());

describe("reports", () => {
  it("computes revenue after discount, profit from the cost snapshot, and refunds apart", async () => {
    const res = await api().get("/api/v1/admin/reports/sales").set(bearer(owner));
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ sales: 1, grossSales: 200, discounts: 20, revenue: 180, tax: 18, collected: 198, costOfGoods: 120, profit: 60, refunds: 1, refunded: 220, unitsSold: 2 });
    expect(res.body.summary.margin).toBeCloseTo(33.3, 1);
    expect(res.body.daily).toHaveLength(30);
    expect(res.body.daily.at(-1)).toMatchObject({ sales: 1, revenue: 180, profit: 60 });
    expect(res.body.byCategory[0]).toMatchObject({ name: "Beverages", units: 2 });
    expect(res.body.byHour).toHaveLength(24);
  });

  it("keeps profit right after the product cost changes", async () => {
    await prisma.product.update({ where: { id: fx.productA.id }, data: { costPrice: 90 } });
    const res = await api().get("/api/v1/admin/reports/sales").set(bearer(owner));
    expect(res.body.summary.profit).toBe(60);
  });

  it("validates the range", async () => {
    expect((await api().get("/api/v1/admin/reports/sales?from=2026-12-10&to=2026-12-01").set(bearer(owner))).status).toBe(400);
    expect((await api().get("/api/v1/admin/reports/sales?from=2020-01-01&to=2026-01-01").set(bearer(owner))).status).toBe(400);
    expect((await api().get("/api/v1/admin/reports/sales?from=yesterday").set(bearer(owner))).status).toBe(422);
  });

  it("builds the dashboard", async () => {
    const res = await api().get("/api/v1/admin/reports/dashboard").set(bearer(owner));
    expect(res.status).toBe(200);
    expect(res.body.today.sales).toBe(1);
    expect(res.body.last14Days).toHaveLength(14);
    expect(res.body.stock.products).toBe(2);
    expect(res.body.recentSales.length).toBe(2);
  });

  it("lists the audit log with filters", async () => {
    const res = await api().get("/api/v1/admin/audit-logs?action=sale").set(bearer(owner));
    expect(res.body.items.length).toBeGreaterThanOrEqual(3);
    expect(res.body.items.every((l: { action: string }) => l.action.includes("SALE"))).toBe(true);
    expect(res.body.entityTypes).toContain("Sale");
  });
});
