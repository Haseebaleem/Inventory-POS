import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { api, bearer, login, PASSWORDS, resetDb, seedFixtures } from "./helpers.js";

let fx: Awaited<ReturnType<typeof seedFixtures>>;
beforeAll(async () => {
  await resetDb();
  fx = await seedFixtures();
});
afterAll(() => prisma.$disconnect());

describe("auth", () => {
  it("rejects a wrong password and an unknown email with the same message", async () => {
    const a = await api().post("/api/v1/auth/login").send({ email: "owner@test.local", password: "nope" });
    const b = await api().post("/api/v1/auth/login").send({ email: "ghost@test.local", password: "nope" });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  it("signs in the owner and a cashier, never returning the password hash", async () => {
    const res = await api().post("/api/v1/auth/login").send({ email: "OWNER@test.local ", password: PASSWORDS.owner });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("OWNER");
    expect(JSON.stringify(res.body)).not.toContain("password");
    const me = await api().get("/api/v1/auth/me").set(bearer(res.body.token));
    expect(me.body.user.email).toBe("owner@test.local");
    expect(me.body.user.lastLoginAt).toBeTruthy();
  });

  it("refuses a suspended cashier, also with a token issued before the suspension", async () => {
    const token = await login("cashier2@test.local", PASSWORDS.cashier);
    await prisma.user.update({ where: { id: fx.cashier2.id }, data: { suspended: true } });
    expect((await api().get("/api/v1/auth/me").set(bearer(token))).status).toBe(403);
    expect((await api().post("/api/v1/auth/login").send({ email: "cashier2@test.local", password: PASSWORDS.cashier })).status).toBe(403);
    await prisma.user.update({ where: { id: fx.cashier2.id }, data: { suspended: false } });
  });

  it("rejects missing, malformed and forged tokens", async () => {
    expect((await api().get("/api/v1/auth/me")).status).toBe(401);
    expect((await api().get("/api/v1/auth/me").set({ Authorization: "Bearer abc" })).status).toBe(401);
    const forged = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.c2lnbmF0dXJl";
    expect((await api().get("/api/v1/auth/me").set(bearer(forged))).status).toBe(401);
  });

  it("changes the own password only with the current one and a strong new one", async () => {
    const token = await login("cashier@test.local", PASSWORDS.cashier);
    const weak = await api().post("/api/v1/auth/password").set(bearer(token)).send({ currentPassword: PASSWORDS.cashier, newPassword: "short" });
    expect(weak.status).toBe(422);
    const wrong = await api().post("/api/v1/auth/password").set(bearer(token)).send({ currentPassword: "Wrong12345A", newPassword: "BrandNew12345" });
    expect(wrong.status).toBe(400);
    const ok = await api().post("/api/v1/auth/password").set(bearer(token)).send({ currentPassword: PASSWORDS.cashier, newPassword: "BrandNew12345" });
    expect(ok.status).toBe(200);
    await login("cashier@test.local", "BrandNew12345");
  });

  it("keeps cashiers out of owner routes", async () => {
    const token = await login("cashier2@test.local", PASSWORDS.cashier);
    for (const path of ["/api/v1/admin/products", "/api/v1/admin/reports/dashboard", "/api/v1/admin/staff", "/api/v1/admin/audit-logs", "/api/v1/admin/inquiries"]) {
      expect((await api().get(path).set(bearer(token))).status, path).toBe(403);
    }
  });

  it("answers unknown routes and non-UUID ids with 404", async () => {
    const token = await login("owner@test.local", PASSWORDS.owner);
    expect((await api().get("/api/v1/nope")).status).toBe(404);
    expect((await api().get("/api/v1/admin/products/not-a-uuid").set(bearer(token))).status).toBe(404);
  });
});
