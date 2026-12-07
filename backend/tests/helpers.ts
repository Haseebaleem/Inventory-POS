import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

export const app = createApp();
export const api = () => request(app);

export async function resetDb() {
  await prisma.$executeRawUnsafe(
    `TRUNCATE "AuditLog", "SaleItem", "Sale", "StockMovement", "Product", "Category", "Inquiry", "User", "BusinessProfile" RESTART IDENTITY CASCADE`,
  );
}

export const PASSWORDS = { owner: "OwnerPass123", cashier: "CashierPass123" };

/** Shop with 10% tax, an owner, two cashiers, one category and two products (A: 50 @100, B: 5 @200). */
export async function seedFixtures() {
  const business = await prisma.businessProfile.create({ data: { name: "Test Store", currency: "PKR", taxRate: 10 } });
  const hash = (p: string) => bcrypt.hash(p, 4);
  const owner = await prisma.user.create({ data: { email: "owner@test.local", password: await hash(PASSWORDS.owner), name: "Test Owner", role: "OWNER", businessProfileId: business.id } });
  const cashier = await prisma.user.create({ data: { email: "cashier@test.local", password: await hash(PASSWORDS.cashier), name: "Test Cashier", role: "CASHIER", businessProfileId: business.id } });
  const cashier2 = await prisma.user.create({ data: { email: "cashier2@test.local", password: await hash(PASSWORDS.cashier), name: "Other Cashier", role: "CASHIER", businessProfileId: business.id } });
  const category = await prisma.category.create({ data: { name: "Beverages", slug: "beverages" } });
  const productA = await prisma.product.create({ data: { sku: "TEST-A", name: "Cola", price: 100, costPrice: 60, stock: 50, lowStockThreshold: 10, categoryId: category.id } });
  const productB = await prisma.product.create({ data: { sku: "TEST-B", name: "Juice", price: 200, costPrice: 130, stock: 5, lowStockThreshold: 10, categoryId: category.id } });
  return { business, owner, cashier, cashier2, category, productA, productB };
}

export async function login(email: string, password: string) {
  const res = await api().post("/api/v1/auth/login").send({ email, password });
  if (res.status !== 200) throw new Error(`login ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token as string;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
