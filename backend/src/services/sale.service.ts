import { prisma } from "../config/prisma.js";
import { Prisma, Role, SaleStatus, StockMovementType } from "../generated/prisma/client.js";
import type { AuthUser } from "../middleware/auth.js";
import { compactDay, endOfDay, startOfDay } from "../utils/dates.js";
import { AppError } from "../utils/errors.js";
import { paged, skipTake } from "../utils/pagination.js";
import { audit, type Actor } from "./audit.service.js";

type DecimalValue = string | number | Prisma.Decimal;
const D = (v: DecimalValue) => new Prisma.Decimal(v);
const round2 = (d: Prisma.Decimal) => d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export interface CreateSaleInput {
  items: { productId: string; quantity: number }[];
  paymentMethod: "CASH" | "CARD";
  discount?: { type: "AMOUNT" | "PERCENT"; value: number } | undefined;
  amountTendered?: number | undefined;
}

/** Totals from line totals: discount comes off the subtotal, tax is charged on what is left. */
export function computeTotals(lineTotals: Prisma.Decimal[], taxRatePct: DecimalValue, discount?: CreateSaleInput["discount"]) {
  const subtotal = round2(lineTotals.reduce((s, l) => s.add(l), D(0)));
  let discountAmount = D(0);
  if (discount) discountAmount = discount.type === "PERCENT" ? round2(subtotal.mul(discount.value).div(100)) : D(discount.value);
  if (discountAmount.gt(subtotal)) throw AppError.badRequest("The discount is larger than the subtotal");
  const taxable = subtotal.sub(discountAmount);
  const taxAmount = round2(taxable.mul(taxRatePct).div(100));
  return { subtotal, discountAmount, taxAmount, total: taxable.add(taxAmount) };
}

const saleInclude = {
  cashier: { select: { id: true, name: true, email: true } },
  items: { include: { product: { select: { id: true, imageUrl: true, sku: true } } } },
} satisfies Prisma.SaleInclude;

/**
 * One transaction: a per-day advisory lock serialises sale numbers, `FOR UPDATE` locks every product
 * in the cart (so two tills cannot sell the last unit twice), then the sale, its items, the stock
 * decrements and the stock movements are written together or not at all.
 */
export async function createSale(actor: Actor, input: CreateSaleInput) {
  const profile = await prisma.businessProfile.findFirst({ select: { taxRate: true } });
  const taxRate = profile?.taxRate ?? D(0);

  return prisma.$transaction(
    async (tx) => {
      const now = new Date();
      const day = compactDay(now);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${Number(day)}::bigint)`;

      const ids = input.items.map((i) => i.productId);
      // Lock in id order so two carts never wait on each other in a cycle.
      await tx.$queryRaw`SELECT id FROM "Product" WHERE id IN (${Prisma.join([...ids].sort())}) ORDER BY id FOR UPDATE`;
      const products = new Map((await tx.product.findMany({ where: { id: { in: ids } } })).map((p) => [p.id, p]));

      const lines = input.items.map((item) => {
        const p = products.get(item.productId);
        if (!p) throw AppError.badRequest("A product in the cart no longer exists");
        if (!p.active) throw AppError.badRequest(`"${p.name}" is no longer for sale`);
        if (p.stock < item.quantity) throw AppError.conflict(`Only ${p.stock} of "${p.name}" left in stock`);
        return { p, quantity: item.quantity, lineTotal: p.price.mul(item.quantity) };
      });

      const totals = computeTotals(
        lines.map((l) => l.lineTotal),
        taxRate,
        input.discount,
      );

      let amountTendered: Prisma.Decimal | null = null;
      let changeDue: Prisma.Decimal | null = null;
      if (input.paymentMethod === "CASH") {
        amountTendered = input.amountTendered !== undefined ? D(input.amountTendered) : totals.total;
        if (amountTendered.lt(totals.total)) throw AppError.badRequest("The cash received is less than the total");
        changeDue = amountTendered.sub(totals.total);
      }

      const todayCount = await tx.sale.count({ where: { createdAt: { gte: startOfDay(now), lte: endOfDay(now) } } });
      const saleNumber = `S-${day}-${String(todayCount + 1).padStart(5, "0")}`;

      const sale = await tx.sale.create({
        data: {
          saleNumber,
          cashierId: actor.userId,
          ...totals,
          paymentMethod: input.paymentMethod,
          amountTendered,
          changeDue,
          status: SaleStatus.COMPLETED,
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              productName: l.p.name,
              productPrice: l.p.price,
              productCost: l.p.costPrice,
              quantity: l.quantity,
              lineTotal: l.lineTotal,
            })),
          },
        },
        include: saleInclude,
      });

      for (const l of lines) {
        await tx.product.update({ where: { id: l.p.id }, data: { stock: { decrement: l.quantity } } });
      }
      await tx.stockMovement.createMany({
        data: lines.map((l) => ({ productId: l.p.id, type: StockMovementType.SALE, quantity: -l.quantity, reason: `Sale ${saleNumber}`, actorId: actor.userId })),
      });
      await audit(actor, "SALE_CREATE", "Sale", sale.id, { saleNumber, total: totals.total.toString(), items: lines.length, payment: input.paymentMethod }, tx);
      return sale;
    },
    { timeout: 15_000 },
  );
}

export interface SalesListQuery {
  from?: string | undefined;
  to?: string | undefined;
  search?: string | undefined;
  cashierId?: string | undefined;
  paymentMethod?: "CASH" | "CARD" | undefined;
  status?: "COMPLETED" | "REFUNDED" | undefined;
  page: number;
  pageSize: number;
}

/** `from` / `to` are whole UTC days. Cashiers only ever see their own sales. */
export function salesWhere(user: AuthUser, q: Omit<SalesListQuery, "page" | "pageSize">): Prisma.SaleWhereInput {
  const where: Prisma.SaleWhereInput = {};
  if (user.role === Role.CASHIER) where.cashierId = user.id;
  else if (q.cashierId) where.cashierId = q.cashierId;
  if (q.paymentMethod) where.paymentMethod = q.paymentMethod;
  if (q.status) where.status = q.status;
  if (q.search) where.saleNumber = { contains: q.search.toUpperCase() };
  if (q.from || q.to) {
    where.createdAt = {
      ...(q.from ? { gte: startOfDay(new Date(q.from)) } : {}),
      ...(q.to ? { lte: endOfDay(new Date(q.to)) } : {}),
    };
  }
  return where;
}

export async function listSales(user: AuthUser, q: SalesListQuery) {
  const where = salesWhere(user, q);
  const [items, total, sums] = await Promise.all([
    prisma.sale.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { cashier: { select: { id: true, name: true } }, _count: { select: { items: true } } },
      ...skipTake(q.page, q.pageSize),
    }),
    prisma.sale.count({ where }),
    prisma.sale.aggregate({ where: { ...where, status: SaleStatus.COMPLETED }, _sum: { total: true } }),
  ]);
  return { ...paged(items, total, q.page, q.pageSize), completedTotal: (sums._sum.total ?? 0).toString() };
}

export async function getSale(user: AuthUser, id: string) {
  const sale = await prisma.sale.findUnique({ where: { id }, include: saleInclude });
  // A cashier gets "not found" for someone else's sale: no hint that it exists.
  if (!sale || (user.role === Role.CASHIER && sale.cashierId !== user.id)) throw AppError.notFound("Sale not found");
  return sale;
}

/** Owners refund any sale; a cashier only their own sale of today. Stock goes back with a RETURN movement. */
export async function refundSale(user: AuthUser, actor: Actor, id: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Sale" WHERE id = ${id} FOR UPDATE`;
    const sale = locked.length ? await tx.sale.findUnique({ where: { id }, include: { items: true } }) : null;
    if (!sale || (user.role === Role.CASHIER && sale.cashierId !== user.id)) throw AppError.notFound("Sale not found");
    if (sale.status === SaleStatus.REFUNDED) throw AppError.conflict("This sale is already refunded");
    if (user.role === Role.CASHIER && sale.createdAt < startOfDay(new Date())) {
      throw AppError.forbidden("Cashiers can refund only today's sales. Ask the owner.");
    }
    for (const item of sale.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
    }
    await tx.stockMovement.createMany({
      data: sale.items.map((i) => ({ productId: i.productId, type: StockMovementType.RETURN, quantity: i.quantity, reason: `Refund ${sale.saleNumber}`, notes: reason, actorId: user.id })),
    });
    const updated = await tx.sale.update({ where: { id }, data: { status: SaleStatus.REFUNDED, refundedAt: new Date(), refundReason: reason }, include: saleInclude });
    await audit(actor, "SALE_REFUND", "Sale", id, { saleNumber: sale.saleNumber, total: sale.total.toString(), reason }, tx);
    return updated;
  });
}
