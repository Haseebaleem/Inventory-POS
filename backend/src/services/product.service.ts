import { prisma } from "../config/prisma.js";
import { Prisma, StockMovementType } from "../generated/prisma/client.js";
import { AppError } from "../utils/errors.js";
import { removeImage, storeImage } from "../utils/images.js";
import { paged, skipTake } from "../utils/pagination.js";
import { audit, type Actor } from "./audit.service.js";

export interface ProductListQuery {
  search?: string | undefined;
  categoryId?: string | undefined;
  status: "all" | "active" | "inactive" | "low" | "out";
  sort: "newest" | "name" | "stock" | "price";
  page: number;
  pageSize: number;
}

const searchWhere = (q: string): Prisma.ProductWhereInput => ({
  OR: [
    { name: { contains: q, mode: "insensitive" } },
    { sku: { contains: q, mode: "insensitive" } },
    { barcode: { contains: q } },
  ],
});

/** Filters run in the database, before paging, so totals and pages are right. */
export async function listProducts(q: ProductListQuery) {
  const where: Prisma.ProductWhereInput = {
    ...(q.search ? searchWhere(q.search) : {}),
    ...(q.categoryId ? { categoryId: q.categoryId } : {}),
  };
  if (q.status === "active") where.active = true;
  if (q.status === "inactive") where.active = false;
  if (q.status === "out") Object.assign(where, { active: true, stock: 0 });
  if (q.status === "low") Object.assign(where, { active: true, stock: { gt: 0, lte: prisma.product.fields.lowStockThreshold } });

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = {
    newest: [{ createdAt: "desc" as const }],
    name: [{ name: "asc" as const }],
    stock: [{ stock: "asc" as const }, { name: "asc" as const }],
    price: [{ price: "desc" as const }],
  }[q.sort];

  const [items, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: [...orderBy, { id: "asc" }], include: { category: { select: { id: true, name: true } } }, ...skipTake(q.page, q.pageSize) }),
    prisma.product.count({ where }),
  ]);
  return paged(items, total, q.page, q.pageSize);
}

/** Counts for the filter chips on the products page. */
export async function productCounts() {
  const [all, active, low, out] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { active: true } }),
    prisma.product.count({ where: { active: true, stock: { gt: 0, lte: prisma.product.fields.lowStockThreshold } } }),
    prisma.product.count({ where: { active: true, stock: 0 } }),
  ]);
  return { all, active, inactive: all - active, low, out };
}

export async function getProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      stockMovements: { take: 25, orderBy: { createdAt: "desc" }, include: { actor: { select: { id: true, name: true } } } },
    },
  });
  if (!product) throw AppError.notFound("Product not found");
  // Units sold and revenue over the last 30 days.
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const sold = await prisma.saleItem.aggregate({
    where: { productId: id, sale: { status: "COMPLETED", createdAt: { gte: since } } },
    _sum: { quantity: true, lineTotal: true },
  });
  return { ...product, sold30d: sold._sum.quantity ?? 0, revenue30d: (sold._sum.lineTotal ?? 0).toString() };
}

interface ProductInput {
  sku: string;
  barcode?: string | null | undefined;
  name: string;
  description?: string | null | undefined;
  price: number;
  costPrice: number;
  stock: number;
  lowStockThreshold: number;
  categoryId: string;
  active?: boolean | undefined;
}

async function assertCategory(id: string) {
  if (!(await prisma.category.findUnique({ where: { id } }))) throw AppError.badRequest("That category does not exist");
}

export async function createProduct(actor: Actor, input: ProductInput, image?: Buffer) {
  await assertCategory(input.categoryId);
  const imageUrl = image ? await storeImage(image, "products", 800) : null;
  try {
    return await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku: input.sku,
          barcode: input.barcode ?? null,
          name: input.name,
          description: input.description ?? null,
          price: input.price,
          costPrice: input.costPrice,
          stock: input.stock,
          lowStockThreshold: input.lowStockThreshold,
          categoryId: input.categoryId,
          active: input.active ?? true,
          imageUrl,
        },
      });
      if (input.stock > 0) {
        await tx.stockMovement.create({
          data: { productId: product.id, type: StockMovementType.PURCHASE, quantity: input.stock, reason: "Opening stock", actorId: actor.userId },
        });
      }
      await audit(actor, "PRODUCT_CREATE", "Product", product.id, { sku: product.sku, name: product.name }, tx);
      return product;
    });
  } catch (e) {
    await removeImage(imageUrl); // do not leave an orphan image behind
    throw e;
  }
}

export async function updateProduct(actor: Actor, id: string, input: Partial<Omit<ProductInput, "stock">>, image?: Buffer, removeCurrentImage = false) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw AppError.notFound("Product not found");
  if (input.categoryId) await assertCategory(input.categoryId);
  const price = input.price ?? Number(existing.price);
  const cost = input.costPrice ?? Number(existing.costPrice);
  if (price < cost) throw AppError.badRequest("Price is below cost");

  const imageUrl = image ? await storeImage(image, "products", 800) : removeCurrentImage ? null : undefined;
  const data: Prisma.ProductUncheckedUpdateInput = { ...input };
  if (imageUrl !== undefined) data.imageUrl = imageUrl;
  let product;
  try {
    product = await prisma.product.update({ where: { id }, data });
  } catch (e) {
    if (image) await removeImage(imageUrl);
    throw e;
  }
  if (imageUrl !== undefined && existing.imageUrl) await removeImage(existing.imageUrl);
  await audit(actor, "PRODUCT_UPDATE", "Product", id, JSON.parse(JSON.stringify({ ...input, image: image ? "new" : removeCurrentImage ? "removed" : undefined })));
  return product;
}

/** A product that was ever sold is only deactivated (receipts and reports refer to it). */
export async function deleteProduct(actor: Actor, id: string) {
  const existing = await prisma.product.findUnique({ where: { id }, include: { _count: { select: { saleItems: true } } } });
  if (!existing) throw AppError.notFound("Product not found");
  if (existing._count.saleItems > 0) {
    await prisma.product.update({ where: { id }, data: { active: false } });
    await audit(actor, "PRODUCT_DEACTIVATE", "Product", id, { sku: existing.sku, reason: "has sales" });
    return { deleted: false, deactivated: true };
  }
  await prisma.$transaction([prisma.stockMovement.deleteMany({ where: { productId: id } }), prisma.product.delete({ where: { id } })]);
  await removeImage(existing.imageUrl);
  await audit(actor, "PRODUCT_DELETE", "Product", id, { sku: existing.sku, name: existing.name });
  return { deleted: true, deactivated: false };
}

export async function adjustStock(
  actor: Actor,
  id: string,
  input: { type: "PURCHASE" | "RETURN" | "ADJUSTMENT" | "DAMAGE"; quantity: number; reason: string; notes?: string | null | undefined },
) {
  // Purchases and returns add stock, damage removes it; adjustments may go either way.
  let quantity = input.quantity;
  if (input.type === "PURCHASE" || input.type === "RETURN") quantity = Math.abs(quantity);
  if (input.type === "DAMAGE") quantity = -Math.abs(quantity);

  return prisma.$transaction(async (tx) => {
    // Row lock, so a sale running at the same moment cannot interleave.
    const rows = await tx.$queryRaw<{ stock: number }[]>`SELECT stock FROM "Product" WHERE id = ${id} FOR UPDATE`;
    const current = rows[0];
    if (!current) throw AppError.notFound("Product not found");
    const next = current.stock + quantity;
    if (next < 0) throw AppError.badRequest(`Only ${current.stock} in stock: cannot remove ${Math.abs(quantity)}`);
    const product = await tx.product.update({ where: { id }, data: { stock: next } });
    const movement = await tx.stockMovement.create({
      data: { productId: id, type: input.type, quantity, reason: input.reason, notes: input.notes ?? null, actorId: actor.userId },
    });
    await audit(actor, "STOCK_ADJUST", "Product", id, { type: input.type, quantity, reason: input.reason, stock: next }, tx);
    return { product, movement };
  });
}

export async function listMovements(q: { productId?: string | undefined; type?: StockMovementType | undefined; page: number; pageSize: number }) {
  const where: Prisma.StockMovementWhereInput = { ...(q.productId ? { productId: q.productId } : {}), ...(q.type ? { type: q.type } : {}) };
  const [items, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { product: { select: { id: true, name: true, sku: true } }, actor: { select: { id: true, name: true } } },
      ...skipTake(q.page, q.pageSize),
    }),
    prisma.stockMovement.count({ where }),
  ]);
  return paged(items, total, q.page, q.pageSize);
}

/** POS grid: active products only, name / SKU / barcode search. An exact barcode or SKU comes first. */
export async function posSearch(q: string, categoryId: string | undefined, limit: number) {
  const items = await prisma.product.findMany({
    where: { active: true, ...(q ? searchWhere(q) : {}), ...(categoryId ? { categoryId } : {}) },
    orderBy: [{ name: "asc" }],
    take: limit,
    select: { id: true, sku: true, barcode: true, name: true, price: true, stock: true, imageUrl: true, lowStockThreshold: true, categoryId: true },
  });
  const exact = q.toUpperCase();
  return items.sort((a, b) => Number(b.barcode === q || b.sku === exact) - Number(a.barcode === q || a.sku === exact));
}
