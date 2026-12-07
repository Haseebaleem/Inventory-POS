import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { api, bearer, login, PASSWORDS, resetDb, seedFixtures } from "./helpers.js";

let fx: Awaited<ReturnType<typeof seedFixtures>>;
let owner: string;
beforeAll(async () => {
  await resetDb();
  fx = await seedFixtures();
  owner = await login("owner@test.local", PASSWORDS.owner);
});
afterAll(() => prisma.$disconnect());

const base = { name: "Water", price: 50, costPrice: 30, stock: 20, lowStockThreshold: 5 };

describe("products", () => {
  it("creates a product with opening stock as a PURCHASE movement", async () => {
    const res = await api().post("/api/v1/admin/products").set(bearer(owner)).send({ ...base, sku: "wat-1", categoryId: fx.category.id });
    expect(res.status).toBe(201);
    expect(res.body.product.sku).toBe("WAT-1");
    const moves = await prisma.stockMovement.findMany({ where: { productId: res.body.product.id } });
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ type: "PURCHASE", quantity: 20 });
  });

  it("rejects a duplicate SKU with 409 and a price below cost with 422", async () => {
    const dup = await api().post("/api/v1/admin/products").set(bearer(owner)).send({ ...base, sku: "TEST-A", categoryId: fx.category.id });
    expect(dup.status).toBe(409);
    expect(dup.body.error.message).toMatch(/SKU/);
    const cheap = await api().post("/api/v1/admin/products").set(bearer(owner)).send({ ...base, sku: "X-1", price: 10, categoryId: fx.category.id });
    expect(cheap.status).toBe(422);
  });

  it("filters low stock in the database, so totals and pages are right", async () => {
    for (let i = 0; i < 25; i++) {
      await prisma.product.create({ data: { sku: `LOW-${i}`, name: `Low ${i}`, price: 10, costPrice: 5, stock: 1, lowStockThreshold: 3, categoryId: fx.category.id } });
    }
    const p1 = await api().get("/api/v1/admin/products?status=low&pageSize=20").set(bearer(owner));
    expect(p1.status).toBe(200);
    expect(p1.body.total).toBe(26); // 25 + TEST-B (5 <= 10)
    expect(p1.body.items).toHaveLength(20);
    expect(p1.body.pages).toBe(2);
    expect(p1.body.items.every((p: { stock: number; lowStockThreshold: number }) => p.stock <= p.lowStockThreshold)).toBe(true);
    const counts = await api().get("/api/v1/admin/products/counts").set(bearer(owner));
    expect(counts.body.low).toBe(26);
  });

  it("searches by name, SKU and barcode", async () => {
    await prisma.product.update({ where: { id: fx.productA.id }, data: { barcode: "8964000111222" } });
    for (const q of ["cola", "test-a", "8964000111222"]) {
      const res = await api().get(`/api/v1/admin/products?search=${q}`).set(bearer(owner));
      expect(res.body.items.map((p: { id: string }) => p.id), q).toContain(fx.productA.id);
    }
  });

  it("adjusts stock: purchases add, damage removes, never below zero", async () => {
    const add = await api().post(`/api/v1/admin/products/${fx.productB.id}/stock`).set(bearer(owner)).send({ type: "PURCHASE", quantity: -10, reason: "Delivery" });
    expect(add.body.product.stock).toBe(15);
    const dmg = await api().post(`/api/v1/admin/products/${fx.productB.id}/stock`).set(bearer(owner)).send({ type: "DAMAGE", quantity: 3, reason: "Broken" });
    expect(dmg.body.product.stock).toBe(12);
    const neg = await api().post(`/api/v1/admin/products/${fx.productB.id}/stock`).set(bearer(owner)).send({ type: "ADJUSTMENT", quantity: -99, reason: "Count" });
    expect(neg.status).toBe(400);
    const audit = await prisma.auditLog.count({ where: { action: "STOCK_ADJUST", entityId: fx.productB.id } });
    expect(audit).toBe(2);
  });

  it("deactivates a sold product instead of deleting it; deletes an unsold one", async () => {
    const cashier = await login("cashier@test.local", PASSWORDS.cashier);
    await api().post("/api/v1/pos/sales").set(bearer(cashier)).send({ items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const sold = await api().delete(`/api/v1/admin/products/${fx.productA.id}`).set(bearer(owner));
    expect(sold.body).toMatchObject({ deleted: false, deactivated: true });
    const fresh = await prisma.product.create({ data: { sku: "DEL-1", name: "Temp", price: 1, costPrice: 1, categoryId: fx.category.id } });
    const del = await api().delete(`/api/v1/admin/products/${fresh.id}`).set(bearer(owner));
    expect(del.body.deleted).toBe(true);
    await prisma.product.update({ where: { id: fx.productA.id }, data: { active: true } });
  });

  it("refuses to delete a category that still has products", async () => {
    const res = await api().delete(`/api/v1/admin/categories/${fx.category.id}`).set(bearer(owner));
    expect(res.status).toBe(409);
    const dup = await api().post("/api/v1/admin/categories").set(bearer(owner)).send({ name: "beverages" });
    expect(dup.status).toBe(409);
  });

  it("exports products as CSV with formula cells neutralised", async () => {
    await prisma.product.create({ data: { sku: "CSV-1", name: "=HYPERLINK(\"x\")", price: 1, costPrice: 1, categoryId: fx.category.id } });
    const res = await api().get("/api/v1/admin/products/export").set(bearer(owner));
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.text).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
