import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { computeTotals } from "../src/services/sale.service.js";
import { Prisma } from "../src/generated/prisma/client.js";
import { api, bearer, login, PASSWORDS, resetDb, seedFixtures } from "./helpers.js";

let fx: Awaited<ReturnType<typeof seedFixtures>>;
let owner: string;
let cashier: string;
let cashier2: string;
beforeAll(async () => {
  await resetDb();
  fx = await seedFixtures();
  owner = await login("owner@test.local", PASSWORDS.owner);
  cashier = await login("cashier@test.local", PASSWORDS.cashier);
  cashier2 = await login("cashier2@test.local", PASSWORDS.cashier);
});
afterAll(() => prisma.$disconnect());

const sell = (token: string, body: object) => api().post("/api/v1/pos/sales").set(bearer(token)).send(body);

describe("totals", () => {
  const D = (n: number) => new Prisma.Decimal(n);
  it("takes the discount off before tax", () => {
    const t = computeTotals([D(200), D(100)], 10, { type: "PERCENT", value: 10 });
    expect(t.subtotal.toString()).toBe("300");
    expect(t.discountAmount.toString()).toBe("30");
    expect(t.taxAmount.toString()).toBe("27");
    expect(t.total.toString()).toBe("297");
  });
  it("rounds tax to cents and refuses a discount above the subtotal", () => {
    expect(computeTotals([D(9.99)], 7.5).taxAmount.toString()).toBe("0.75");
    expect(() => computeTotals([D(10)], 0, { type: "AMOUNT", value: 11 })).toThrow(/larger/);
  });
});

describe("sales", () => {
  it("completes a cash sale: totals, change, cost snapshot, stock and movements", async () => {
    const res = await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 3 }], paymentMethod: "CASH", amountTendered: 400 });
    expect(res.status).toBe(201);
    const s = res.body.sale;
    expect(s.saleNumber).toMatch(/^S-\d{8}-00001$/);
    expect([s.subtotal, s.taxAmount, s.total, s.changeDue]).toEqual(["300", "30", "330", "70"]);
    expect(s.items[0]).toMatchObject({ productName: "Cola", productCost: "60", quantity: 3 });
    expect((await prisma.product.findUniqueOrThrow({ where: { id: fx.productA.id } })).stock).toBe(47);
    expect(await prisma.stockMovement.count({ where: { productId: fx.productA.id, type: "SALE", quantity: -3 } })).toBe(1);
  });

  it("refuses cash below the total, a duplicate line, and more than in stock", async () => {
    expect((await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CASH", amountTendered: 50 })).status).toBe(400);
    expect((await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 1 }, { productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" })).status).toBe(422);
    const over = await sell(cashier, { items: [{ productId: fx.productB.id, quantity: 6 }], paymentMethod: "CARD" });
    expect(over.status).toBe(409);
    expect(over.body.error.message).toMatch(/Only 5/);
  });

  it("numbers sales one after another within the day", async () => {
    const a = await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const b = await sell(cashier2, { items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const n = (s: string) => Number(s.split("-")[2]);
    expect(n(b.body.sale.saleNumber)).toBe(n(a.body.sale.saleNumber) + 1);
  });

  it("never oversells: 5 tills race for the last 2 units", async () => {
    await prisma.product.update({ where: { id: fx.productB.id }, data: { stock: 2 } });
    const results = await Promise.all(Array.from({ length: 5 }, () => sell(cashier, { items: [{ productId: fx.productB.id, quantity: 1 }], paymentMethod: "CARD" })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: fx.productB.id } })).stock).toBe(0);
    const numbers = results.filter((r) => r.status === 201).map((r) => r.body.sale.saleNumber);
    expect(new Set(numbers).size).toBe(2);
  });

  it("shows a cashier only their own sales; someone else's is a 404", async () => {
    const mine = await sell(cashier2, { items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const list = await api().get("/api/v1/pos/sales").set(bearer(cashier));
    expect(list.body.items.every((s: { cashier: { id: string } }) => s.cashier.id === fx.cashier.id)).toBe(true);
    expect((await api().get(`/api/v1/pos/sales/${mine.body.sale.id}`).set(bearer(cashier))).status).toBe(404);
    expect((await api().get(`/api/v1/pos/sales/${mine.body.sale.id}`).set(bearer(owner))).status).toBe(200);
  });

  it("refunds once, restores stock, and limits cashiers to today's own sales", async () => {
    const sale = (await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 2 }], paymentMethod: "CARD" })).body.sale;
    const before = (await prisma.product.findUniqueOrThrow({ where: { id: fx.productA.id } })).stock;
    expect((await api().post(`/api/v1/pos/sales/${sale.id}/refund`).set(bearer(cashier2)).send({ reason: "Not mine" })).status).toBe(404);
    const ok = await api().post(`/api/v1/pos/sales/${sale.id}/refund`).set(bearer(cashier)).send({ reason: "Wrong item" });
    expect(ok.body.sale.status).toBe("REFUNDED");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: fx.productA.id } })).stock).toBe(before + 2);
    expect((await api().post(`/api/v1/pos/sales/${sale.id}/refund`).set(bearer(owner)).send({ reason: "Again" })).status).toBe(409);

    const old = (await sell(cashier, { items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" })).body.sale;
    await prisma.sale.update({ where: { id: old.id }, data: { createdAt: new Date(Date.now() - 2 * 86_400_000) } });
    expect((await api().post(`/api/v1/pos/sales/${old.id}/refund`).set(bearer(cashier)).send({ reason: "Late" })).status).toBe(403);
    expect((await api().post(`/api/v1/pos/sales/${old.id}/refund`).set(bearer(owner)).send({ reason: "Owner ok" })).status).toBe(200);
  });

  it("gives a cashier their own day", async () => {
    const res = await api().get("/api/v1/pos/my-day").set(bearer(cashier2));
    expect(res.body.sales).toBeGreaterThan(0);
    expect(res.body.total).toBeCloseTo(res.body.cash + res.body.card, 2);
  });

  it("exports only the cashier's own sales as CSV", async () => {
    const res = await api().get("/api/v1/pos/sales/export").set(bearer(cashier2));
    expect(res.status).toBe(200);
    expect(res.text).toContain("Other Cashier");
    expect(res.text).not.toContain("Test Cashier");
  });
});
