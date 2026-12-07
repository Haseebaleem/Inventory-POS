import { prisma } from "../config/prisma.js";
import { Prisma, SaleStatus } from "../generated/prisma/client.js";
import type { AuthUser } from "../middleware/auth.js";
import { toCsv } from "../utils/csv.js";
import { addDays, dayKey, endOfDay, startOfDay } from "../utils/dates.js";
import { AppError } from "../utils/errors.js";
import { salesWhere, type SalesListQuery } from "./sale.service.js";

const num = (v: unknown) => Number(v ?? 0);
const money = (v: unknown) => Math.round(num(v) * 100) / 100;

/** Default range: the last 30 days including today. At most 366 days. */
export function resolveRange(from?: string, to?: string) {
  const end = endOfDay(to ? new Date(to) : new Date());
  const start = startOfDay(from ? new Date(from) : addDays(end, -29));
  if (start > end) throw AppError.badRequest("The start date is after the end date");
  if (end.getTime() - start.getTime() > 366 * 86_400_000) throw AppError.badRequest("Pick a range of at most one year");
  return { start, end };
}

/** Revenue = what was sold before tax, after discounts. Profit = revenue − cost of the goods sold. */
async function summary(start: Date, end: Date) {
  const [s] = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT COUNT(*) FILTER (WHERE status = 'COMPLETED')                          AS sales,
           COALESCE(SUM(subtotal) FILTER (WHERE status = 'COMPLETED'), 0)        AS gross,
           COALESCE(SUM("discountAmount") FILTER (WHERE status = 'COMPLETED'), 0) AS discounts,
           COALESCE(SUM("taxAmount") FILTER (WHERE status = 'COMPLETED'), 0)     AS tax,
           COALESCE(SUM(total) FILTER (WHERE status = 'COMPLETED'), 0)           AS collected,
           COUNT(*) FILTER (WHERE status = 'REFUNDED')                           AS refunds,
           COALESCE(SUM(total) FILTER (WHERE status = 'REFUNDED'), 0)            AS refunded
    FROM "Sale" WHERE "createdAt" BETWEEN ${start} AND ${end}`;
  const [c] = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT COALESCE(SUM(i."productCost" * i.quantity), 0) AS cogs, COALESCE(SUM(i.quantity), 0) AS units
    FROM "SaleItem" i JOIN "Sale" s ON s.id = i."saleId"
    WHERE s.status = 'COMPLETED' AND s."createdAt" BETWEEN ${start} AND ${end}`;
  const revenue = num(s?.gross) - num(s?.discounts);
  const profit = revenue - num(c?.cogs);
  const sales = num(s?.sales);
  return {
    sales,
    unitsSold: num(c?.units),
    grossSales: money(s?.gross),
    discounts: money(s?.discounts),
    revenue: money(revenue),
    tax: money(s?.tax),
    collected: money(s?.collected),
    costOfGoods: money(c?.cogs),
    profit: money(profit),
    margin: revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0,
    averageSale: sales > 0 ? money(num(s?.collected) / sales) : 0,
    refunds: num(s?.refunds),
    refunded: money(s?.refunded),
  };
}

/** One row per day in the range, zero-filled. */
async function daily(start: Date, end: Date) {
  const [sales, costs] = await Promise.all([
    prisma.$queryRaw<{ day: Date; sales: bigint; revenue: unknown }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS sales, SUM(subtotal - "discountAmount") AS revenue
      FROM "Sale" WHERE status = 'COMPLETED' AND "createdAt" BETWEEN ${start} AND ${end} GROUP BY 1`,
    prisma.$queryRaw<{ day: Date; cogs: unknown }[]>`
      SELECT date_trunc('day', s."createdAt") AS day, SUM(i."productCost" * i.quantity) AS cogs
      FROM "SaleItem" i JOIN "Sale" s ON s.id = i."saleId"
      WHERE s.status = 'COMPLETED' AND s."createdAt" BETWEEN ${start} AND ${end} GROUP BY 1`,
  ]);
  const byDay = new Map(sales.map((r) => [dayKey(new Date(r.day)), r]));
  const cogsByDay = new Map(costs.map((r) => [dayKey(new Date(r.day)), num(r.cogs)]));
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const k = dayKey(d);
    const r = byDay.get(k);
    out.push({ date: k, sales: num(r?.sales), revenue: money(r?.revenue), profit: money(num(r?.revenue) - (cogsByDay.get(k) ?? 0)) });
  }
  return out;
}

async function breakdowns(start: Date, end: Date) {
  const inRange = Prisma.sql`s.status = 'COMPLETED' AND s."createdAt" BETWEEN ${start} AND ${end}`;
  const [byPayment, byCashier, byCategory, topProducts, byHour] = await Promise.all([
    prisma.$queryRaw<{ method: string; sales: bigint; total: unknown }[]>`
      SELECT s."paymentMethod" AS method, COUNT(*) AS sales, SUM(s.total) AS total FROM "Sale" s WHERE ${inRange} GROUP BY 1 ORDER BY 3 DESC`,
    prisma.$queryRaw<{ id: string; name: string; sales: bigint; total: unknown }[]>`
      SELECT u.id, u.name, COUNT(*) AS sales, SUM(s.total) AS total FROM "Sale" s JOIN "User" u ON u.id = s."cashierId"
      WHERE ${inRange} GROUP BY 1, 2 ORDER BY 4 DESC`,
    prisma.$queryRaw<{ name: string; units: bigint; revenue: unknown; profit: unknown }[]>`
      SELECT c.name, SUM(i.quantity) AS units, SUM(i."lineTotal") AS revenue, SUM(i."lineTotal" - i."productCost" * i.quantity) AS profit
      FROM "SaleItem" i JOIN "Sale" s ON s.id = i."saleId" JOIN "Product" p ON p.id = i."productId" JOIN "Category" c ON c.id = p."categoryId"
      WHERE ${inRange} GROUP BY 1 ORDER BY 3 DESC`,
    prisma.$queryRaw<{ id: string; name: string; sku: string; units: bigint; revenue: unknown; profit: unknown }[]>`
      SELECT p.id, p.name, p.sku, SUM(i.quantity) AS units, SUM(i."lineTotal") AS revenue, SUM(i."lineTotal" - i."productCost" * i.quantity) AS profit
      FROM "SaleItem" i JOIN "Sale" s ON s.id = i."saleId" JOIN "Product" p ON p.id = i."productId"
      WHERE ${inRange} GROUP BY 1, 2, 3 ORDER BY 4 DESC, 5 DESC LIMIT 10`,
    prisma.$queryRaw<{ hour: number; sales: bigint }[]>`
      SELECT EXTRACT(HOUR FROM s."createdAt")::int AS hour, COUNT(*) AS sales FROM "Sale" s WHERE ${inRange} GROUP BY 1`,
  ]);
  const hours = new Map(byHour.map((h) => [h.hour, num(h.sales)]));
  return {
    byPayment: byPayment.map((r) => ({ method: r.method, sales: num(r.sales), total: money(r.total) })),
    byCashier: byCashier.map((r) => ({ id: r.id, name: r.name, sales: num(r.sales), total: money(r.total) })),
    byCategory: byCategory.map((r) => ({ name: r.name, units: num(r.units), revenue: money(r.revenue), profit: money(r.profit) })),
    topProducts: topProducts.map((r) => ({ id: r.id, name: r.name, sku: r.sku, units: num(r.units), revenue: money(r.revenue), profit: money(r.profit) })),
    byHour: Array.from({ length: 24 }, (_, hour) => ({ hour, sales: hours.get(hour) ?? 0 })),
  };
}

export async function salesReport(from?: string, to?: string) {
  const { start, end } = resolveRange(from, to);
  // The same length of time just before, for "vs previous period".
  const span = end.getTime() - start.getTime() + 1;
  const prevStart = new Date(start.getTime() - span);
  const prevEnd = new Date(start.getTime() - 1);
  const [current, previous, series, parts] = await Promise.all([summary(start, end), summary(prevStart, prevEnd), daily(start, end), breakdowns(start, end)]);
  return { from: dayKey(start), to: dayKey(end), summary: current, previous, daily: series, ...parts };
}

export async function dashboard() {
  const now = new Date();
  const today = startOfDay(now);
  const [todaySum, yesterdaySum, series, parts, stock, lowStock, recentSales] = await Promise.all([
    summary(today, endOfDay(now)),
    // Yesterday up to this time of day, so a morning is not compared with a whole day.
    summary(addDays(today, -1), addDays(now, -1)),
    daily(addDays(today, -13), endOfDay(now)),
    breakdowns(addDays(today, -29), endOfDay(now)),
    prisma.$queryRaw<Record<string, unknown>[]>`
      SELECT COALESCE(SUM("costPrice" * stock), 0) AS cost, COALESCE(SUM(price * stock), 0) AS retail,
             COUNT(*) FILTER (WHERE stock = 0) AS out, COUNT(*) FILTER (WHERE stock > 0 AND stock <= "lowStockThreshold") AS low,
             COUNT(*) AS products
      FROM "Product" WHERE active = true`,
    prisma.product.findMany({
      where: { active: true, stock: { lte: prisma.product.fields.lowStockThreshold } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      take: 6,
      select: { id: true, name: true, sku: true, stock: true, lowStockThreshold: true, imageUrl: true },
    }),
    prisma.sale.findMany({ take: 6, orderBy: { createdAt: "desc" }, include: { cashier: { select: { name: true } } } }),
  ]);
  const s = stock[0] ?? {};
  return {
    today: todaySum,
    yesterday: yesterdaySum,
    last14Days: series,
    topProducts: parts.topProducts.slice(0, 5),
    byPayment: parts.byPayment,
    byHour: parts.byHour,
    stock: { costValue: money(s.cost), retailValue: money(s.retail), outOfStock: num(s.out), lowStock: num(s.low), products: num(s.products) },
    lowStock,
    recentSales,
  };
}

/** A cashier's own day, for the POS header and "My day". */
export async function myDay(user: AuthUser) {
  const now = new Date();
  const where = { cashierId: user.id, createdAt: { gte: startOfDay(now), lte: endOfDay(now) } };
  const [done, refunds, cash] = await Promise.all([
    prisma.sale.aggregate({ where: { ...where, status: SaleStatus.COMPLETED }, _count: { _all: true }, _sum: { total: true } }),
    prisma.sale.count({ where: { ...where, status: SaleStatus.REFUNDED } }),
    prisma.sale.aggregate({ where: { ...where, status: SaleStatus.COMPLETED, paymentMethod: "CASH" }, _sum: { total: true } }),
  ]);
  const total = money(done._sum.total);
  const cashTotal = money(cash._sum.total);
  return { sales: done._count._all, total, cash: cashTotal, card: money(total - cashTotal), refunds };
}

/** Sales as CSV with the same filters as the list (up to 10,000 rows). */
export async function salesCsv(user: AuthUser, q: Omit<SalesListQuery, "page" | "pageSize">) {
  const sales = await prisma.sale.findMany({
    where: salesWhere(user, q),
    orderBy: { createdAt: "desc" },
    take: 10_000,
    include: { cashier: { select: { name: true } }, _count: { select: { items: true } } },
  });
  return toCsv(
    ["Sale number", "Date (UTC)", "Cashier", "Items", "Subtotal", "Discount", "Tax", "Total", "Payment", "Status", "Refund reason"],
    sales.map((s) => [s.saleNumber, s.createdAt, s.cashier.name, s._count.items, s.subtotal, s.discountAmount, s.taxAmount, s.total, s.paymentMethod, s.status, s.refundReason]),
  );
}

export async function productsCsv() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" }, include: { category: { select: { name: true } } } });
  return toCsv(
    ["SKU", "Barcode", "Name", "Category", "Price", "Cost", "Stock", "Low-stock at", "Active"],
    products.map((p) => [p.sku, p.barcode, p.name, p.category.name, p.price, p.costPrice, p.stock, p.lowStockThreshold, p.active ? "yes" : "no"]),
  );
}
