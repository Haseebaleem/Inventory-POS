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

describe("staff", () => {
  it("creates a cashier only with a strong password and a free email", async () => {
    const weak = await api().post("/api/v1/admin/staff").set(bearer(owner)).send({ email: "new@test.local", name: "New", password: "password" });
    expect(weak.status).toBe(422);
    const ok = await api().post("/api/v1/admin/staff").set(bearer(owner)).send({ email: "new@test.local", name: "New", password: "NewCashier123" });
    expect(ok.status).toBe(201);
    expect(ok.body.staff.role).toBe("CASHIER");
    const dup = await api().post("/api/v1/admin/staff").set(bearer(owner)).send({ email: "new@test.local", name: "Again", password: "NewCashier123" });
    expect(dup.status).toBe(409);
    await login("new@test.local", "NewCashier123");
  });

  it("suspends, restores and resets a password", async () => {
    expect((await api().post(`/api/v1/admin/staff/${fx.cashier2.id}/suspend`).set(bearer(owner))).body.staff.suspended).toBe(true);
    expect((await api().post(`/api/v1/admin/staff/${fx.cashier2.id}/unsuspend`).set(bearer(owner))).body.staff.suspended).toBe(false);
    expect((await api().post(`/api/v1/admin/staff/${fx.cashier2.id}/password`).set(bearer(owner)).send({ password: "ResetByOwner123" })).status).toBe(200);
    await login("cashier2@test.local", "ResetByOwner123");
  });

  it("never touches the owner through staff routes", async () => {
    expect((await api().post(`/api/v1/admin/staff/${fx.owner.id}/suspend`).set(bearer(owner))).status).toBe(404);
    expect((await api().delete(`/api/v1/admin/staff/${fx.owner.id}`).set(bearer(owner))).status).toBe(404);
  });

  it("deletes a cashier without sales, suspends one with sales", async () => {
    const cashier = await login("cashier@test.local", PASSWORDS.cashier);
    await api().post("/api/v1/pos/sales").set(bearer(cashier)).send({ items: [{ productId: fx.productA.id, quantity: 1 }], paymentMethod: "CARD" });
    const withSales = await api().delete(`/api/v1/admin/staff/${fx.cashier.id}`).set(bearer(owner));
    expect(withSales.body).toMatchObject({ deleted: false, suspended: true });
    const fresh = await prisma.user.findUniqueOrThrow({ where: { email: "new@test.local" } });
    expect((await api().delete(`/api/v1/admin/staff/${fresh.id}`).set(bearer(owner))).body.deleted).toBe(true);
  });

  it("lists cashiers with their 30-day sales", async () => {
    const res = await api().get("/api/v1/admin/staff").set(bearer(owner));
    const c = res.body.staff.find((s: { id: string }) => s.id === fx.cashier.id);
    expect(c.sales30d).toBe(1);
    expect(JSON.stringify(res.body)).not.toContain("password");
  });
});
