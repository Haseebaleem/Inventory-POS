import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import { Prisma, Role, StockMovementType } from "../generated/prisma/client.js";
import { addDays, compactDay, startOfDay } from "../utils/dates.js";

/** Sign-in details shown on the login page; each click there fills the next one of a role. */
export const DEMO_ACCOUNTS = [
  { email: "owner@demo.local", password: "Owner12345!", name: "Ayesha Khan", role: Role.OWNER },
  { email: "cashier@demo.local", password: "Cashier12345!", name: "Bilal Ahmed", role: Role.CASHIER },
  { email: "cashier2@demo.local", password: "Cashier12345!", name: "Sara Malik", role: Role.CASHIER },
  { email: "cashier3@demo.local", password: "Cashier12345!", name: "Usman Tariq", role: Role.CASHIER },
] as const;

export const isDemoAccount = (email: string) => DEMO_ACCOUNTS.some((a) => a.email === email);

const BUSINESS = { name: "Corner Mart", address: "Shop 4, Main Boulevard, Gulberg III, Lahore", phone: "+92 42 3577 1200", currency: "PKR", taxRate: 5, receiptFooter: "Thank you for shopping with us! Returns within 7 days with this receipt." };

type P = [sku: string, name: string, price: number, cost: number, barcode?: string];
const CATALOGUE: Record<string, P[]> = {
  Beverages: [
    ["BEV-001", "Cola 500ml", 120, 82, "8964000100011"],
    ["BEV-002", "Orange Juice 1L", 290, 205, "8964000100028"],
    ["BEV-003", "Mineral Water 1.5L", 90, 52, "8964000100035"],
    ["BEV-004", "Iced Tea Lemon 330ml", 150, 98],
    ["BEV-005", "Green Tea 25 bags", 360, 250],
    ["BEV-006", "Instant Coffee 100g", 950, 700],
    ["BEV-007", "Energy Drink 250ml", 260, 180],
    ["BEV-008", "Mango Nectar 1L", 310, 215],
  ],
  Snacks: [
    ["SNK-001", "Potato Chips Salted", 100, 66, "8964000200014"],
    ["SNK-002", "Chocolate Bar 50g", 180, 112],
    ["SNK-003", "Mixed Nuts 200g", 690, 480],
    ["SNK-004", "Butter Cookies", 240, 150],
    ["SNK-005", "Salted Popcorn", 130, 80],
    ["SNK-006", "Nimko Mix 300g", 280, 185],
    ["SNK-007", "Digestive Biscuits", 210, 140],
  ],
  Bakery: [
    ["BAK-001", "White Bread Loaf", 170, 112],
    ["BAK-002", "Butter Croissant", 140, 80],
    ["BAK-003", "Chocolate Muffin", 160, 92],
    ["BAK-004", "Plain Bagel", 110, 60],
    ["BAK-005", "Brown Bread Loaf", 210, 140],
    ["BAK-006", "Rusk Pack", 190, 120],
  ],
  Dairy: [
    ["DRY-001", "Fresh Milk 1L", 260, 200, "8964000300017"],
    ["DRY-002", "Plain Yogurt 500g", 230, 160],
    ["DRY-003", "Cheddar Slices 200g", 540, 380],
    ["DRY-004", "Salted Butter 200g", 480, 350],
    ["DRY-005", "Eggs (dozen)", 420, 330],
    ["DRY-006", "Cream 200ml", 250, 175],
  ],
  Household: [
    ["HOU-001", "Dishwash Liquid 500ml", 340, 230],
    ["HOU-002", "Laundry Powder 1kg", 560, 400],
    ["HOU-003", "Tissue Box 100", 220, 140],
    ["HOU-004", "Garbage Bags 30", 260, 170],
    ["HOU-005", "Hand Soap 250ml", 290, 190],
  ],
  Stationery: [
    ["STA-001", "Notebook A5 Ruled", 220, 130],
    ["STA-002", "Ballpoint Pen Blue", 40, 22],
    ["STA-003", "Pencil HB (pack of 6)", 120, 70],
    ["STA-004", "Mini Stapler", 380, 240],
    ["STA-005", "Highlighter Set", 320, 200],
  ],
};
/** These end the history short of stock, so the low-stock and out-of-stock screens have something to show. */
const SCARCE_FLOOR: Record<string, number> = { "BEV-007": 0, "HOU-002": 0, "SNK-003": 4, "DRY-003": 7, "STA-004": 3, "BAK-005": 9 };
const SCARCE = new Set(Object.keys(SCARCE_FLOOR));
const allDemoSkus = Object.values(CATALOGUE).flat().map(([sku]) => sku);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Small deterministic PRNG, so a reseed produces the same shop. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function ensureAccounts(resetPasswords: boolean) {
  const business = (await prisma.businessProfile.findFirst()) ?? (await prisma.businessProfile.create({ data: BUSINESS }));
  const users = [];
  for (const a of DEMO_ACCOUNTS) {
    const existing = await prisma.user.findUnique({ where: { email: a.email } });
    if (!existing) {
      users.push(await prisma.user.create({ data: { email: a.email, name: a.name, role: a.role, password: await bcrypt.hash(a.password, env.BCRYPT_ROUNDS), businessProfileId: business.id } }));
    } else {
      users.push(
        await prisma.user.update({
          where: { id: existing.id },
          data: { suspended: false, role: a.role, ...(resetPasswords ? { password: await bcrypt.hash(a.password, env.BCRYPT_ROUNDS), name: a.name } : {}) },
        }),
      );
    }
  }
  return { business, users };
}

async function ensureCatalogue(ownerId: string) {
  for (const [categoryName, products] of Object.entries(CATALOGUE)) {
    const slug = slugify(categoryName);
    const category = await prisma.category.upsert({ where: { slug }, update: {}, create: { name: categoryName, slug } });
    for (const [sku, name, price, cost, barcode] of products) {
      const existing = await prisma.product.findUnique({ where: { sku } });
      if (existing) {
        if (!existing.active) await prisma.product.update({ where: { id: existing.id }, data: { active: true } });
        continue;
      }
      const stock = SCARCE.has(sku) ? 40 : 160;
      const p = await prisma.product.create({
        data: { sku, name, price, costPrice: cost, barcode: barcode ?? null, stock, lowStockThreshold: 12, categoryId: category.id },
      });
      await prisma.stockMovement.create({
        data: { productId: p.id, type: StockMovementType.PURCHASE, quantity: stock, reason: "Opening stock", actorId: ownerId, createdAt: addDays(startOfDay(new Date()), -46) },
      });
    }
  }
}

/**
 * Fills every day of the last 45 (up to yesterday) that has fewer than 3 sales with believable
 * sales: 8-22 a day (more at weekends), 1-5 lines each, cash or card, a few discounts and refunds.
 * Stock goes down with SALE movements; a supplier delivery tops a product up when it runs low,
 * except the scarce ones, which stop at their floor (some end low, some sold out).
 */
async function fillHistory(ownerId: string, cashierIds: string[]) {
  const today = startOfDay(new Date());
  const first = addDays(today, -45);
  const perDay = await prisma.$queryRaw<{ day: Date; n: bigint }[]>`
    SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS n FROM "Sale" WHERE "createdAt" >= ${first} AND "createdAt" < ${today} GROUP BY 1`;
  const busy = new Set(perDay.filter((d) => Number(d.n) >= 3).map((d) => compactDay(new Date(d.day))));
  const days: Date[] = [];
  for (let d = first; d < today; d = addDays(d, 1)) if (!busy.has(compactDay(d))) days.push(d);
  if (!days.length) return 0;

  const profile = await prisma.businessProfile.findFirstOrThrow();
  const taxPct = Number(profile.taxRate);
  const products = await prisma.product.findMany({ where: { active: true, sku: { in: allDemoSkus } } });
  const stock = new Map(products.map((p) => [p.id, p.stock]));
  let created = 0;

  for (const day of days) {
    const rand = rng(Number(compactDay(day)));
    const weekend = [5, 6].includes(day.getUTCDay());
    const count = Math.floor((weekend ? 14 : 8) + rand() * (weekend ? 9 : 8));
    const times = Array.from({ length: count }, () => day.getTime() + (9 + rand() * 13) * 3600_000).sort((a, b) => a - b);
    const existingToday = await prisma.sale.count({ where: { saleNumber: { startsWith: `S-${compactDay(day)}-` } } });
    let n = existingToday;
    const movements: Prisma.StockMovementCreateManyInput[] = [];

    for (const t of times) {
      const at = new Date(t);
      const cashierId = cashierIds[Math.floor(rand() * cashierIds.length)]!;
      const lines = new Map<string, number>();
      const lineCount = 1 + Math.floor(rand() * rand() * 5);
      for (let i = 0; i < lineCount; i++) {
        const p = products[Math.floor(rand() * products.length)]!;
        lines.set(p.id, (lines.get(p.id) ?? 0) + 1 + Math.floor(rand() * rand() * 3));
      }
      const items = [];
      for (const [productId, qty] of lines) {
        const p = products.find((x) => x.id === productId)!;
        let have = stock.get(productId) ?? 0;
        if (have < qty + 4 && !SCARCE.has(p.sku)) {
          const delivery = 120;
          have += delivery;
          movements.push({ productId, type: StockMovementType.PURCHASE, quantity: delivery, reason: "Supplier delivery", actorId: ownerId, createdAt: new Date(t - 3600_000) });
        }
        if (have - qty < (SCARCE_FLOOR[p.sku] ?? 0)) continue;
        stock.set(productId, have - qty);
        items.push({ p, qty });
      }
      if (!items.length) continue;

      const subtotal = items.reduce((s, i) => s + Number(i.p.price) * i.qty, 0);
      const discount = rand() < 0.08 ? Math.round(subtotal * 0.05 * 100) / 100 : 0;
      const tax = Math.round((subtotal - discount) * taxPct) / 100;
      const total = Math.round((subtotal - discount + tax) * 100) / 100;
      const cash = rand() < 0.62;
      const tendered = cash ? Math.ceil(total / 100) * 100 + (rand() < 0.3 ? 500 : 0) : null;
      const refunded = rand() < 0.02;
      n += 1;
      const saleNumber = `S-${compactDay(day)}-${String(n).padStart(5, "0")}`;

      await prisma.sale.create({
        data: {
          saleNumber,
          cashierId,
          subtotal,
          discountAmount: discount,
          taxAmount: tax,
          total,
          paymentMethod: cash ? "CASH" : "CARD",
          amountTendered: tendered,
          changeDue: tendered === null ? null : Math.round((tendered - total) * 100) / 100,
          status: refunded ? "REFUNDED" : "COMPLETED",
          refundedAt: refunded ? new Date(t + 1800_000) : null,
          refundReason: refunded ? "Customer changed their mind" : null,
          createdAt: at,
          items: {
            create: items.map((i) => ({ productId: i.p.id, productName: i.p.name, productPrice: i.p.price, productCost: i.p.costPrice, quantity: i.qty, lineTotal: Number(i.p.price) * i.qty })),
          },
        },
      });
      for (const i of items) {
        movements.push({ productId: i.p.id, type: StockMovementType.SALE, quantity: -i.qty, reason: `Sale ${saleNumber}`, actorId: cashierId, createdAt: at });
        if (refunded) {
          stock.set(i.p.id, (stock.get(i.p.id) ?? 0) + i.qty);
          movements.push({ productId: i.p.id, type: StockMovementType.RETURN, quantity: i.qty, reason: `Refund ${saleNumber}`, notes: "Customer changed their mind", actorId: cashierId, createdAt: new Date(t + 1800_000) });
        }
      }
      created += 1;
    }
    if (movements.length) await prisma.stockMovement.createMany({ data: movements });
  }
  for (const [id, s] of stock) await prisma.product.update({ where: { id }, data: { stock: s } });
  return created;
}

/** Idempotent: creates whatever is missing. Used by the seed and on every deploy. */
export async function seedDemo() {
  const { users } = await ensureAccounts(false);
  const owner = users.find((u) => u.role === Role.OWNER)!;
  await ensureCatalogue(owner.id);
  const added = await fillHistory(owner.id, users.filter((u) => u.role === Role.CASHIER).map((u) => u.id));
  logger.info(`Demo shop ready (${added} historic sales added)`);
  return { added };
}

/**
 * Nightly on the public demo: demo sign-ins work again, the shop profile is back to normal,
 * visitors' leftovers older than a day are removed, and yesterday's sales are filled in.
 */
export async function refreshDemo() {
  const { users, business } = await ensureAccounts(true);
  await prisma.businessProfile.update({ where: { id: business.id }, data: BUSINESS });
  const owner = users.find((u) => u.role === Role.OWNER)!;
  await ensureCatalogue(owner.id);

  const dayAgo = addDays(new Date(), -1);
  const demoEmails = DEMO_ACCOUNTS.map((a) => a.email);
  // Visitors' cashiers without sales, and visitors' products never sold.
  const staleUsers = await prisma.user.findMany({ where: { email: { notIn: demoEmails }, createdAt: { lt: dayAgo }, sales: { none: {} } }, select: { id: true } });
  for (const u of staleUsers) {
    await prisma.stockMovement.deleteMany({ where: { actorId: u.id } });
    await prisma.auditLog.updateMany({ where: { userId: u.id }, data: { userId: null } });
    await prisma.user.delete({ where: { id: u.id } });
  }
  const staleProducts = await prisma.product.findMany({ where: { sku: { notIn: allDemoSkus }, createdAt: { lt: dayAgo }, saleItems: { none: {} } }, select: { id: true } });
  if (staleProducts.length) {
    await prisma.stockMovement.deleteMany({ where: { productId: { in: staleProducts.map((p) => p.id) } } });
    await prisma.product.deleteMany({ where: { id: { in: staleProducts.map((p) => p.id) } } });
  }
  await prisma.category.deleteMany({ where: { name: { notIn: Object.keys(CATALOGUE) }, products: { none: {} } } });
  // Old contact messages and audit rows do not pile up.
  await prisma.inquiry.deleteMany({ where: { createdAt: { lt: addDays(new Date(), -30) } } });
  await prisma.auditLog.deleteMany({ where: { createdAt: { lt: addDays(new Date(), -60) } } });

  const added = await fillHistory(owner.id, users.filter((u) => u.role === Role.CASHIER).map((u) => u.id));
  return { removedUsers: staleUsers.length, removedProducts: staleProducts.length, addedSales: added };
}
