import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/errors.js";
import { audit, type Actor } from "./audit.service.js";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";

export const listCategories = () =>
  prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });

async function assertFree(name: string, exceptId?: string) {
  const slug = slugify(name);
  const clash = await prisma.category.findFirst({
    where: { OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }], ...(exceptId ? { NOT: { id: exceptId } } : {}) },
  });
  if (clash) throw AppError.conflict(`A category named "${clash.name}" already exists`);
  return slug;
}

export async function createCategory(actor: Actor, name: string) {
  const slug = await assertFree(name);
  const category = await prisma.category.create({ data: { name, slug } });
  await audit(actor, "CATEGORY_CREATE", "Category", category.id, { name });
  return category;
}

export async function updateCategory(actor: Actor, id: string, name: string) {
  const slug = await assertFree(name, id);
  const category = await prisma.category.update({ where: { id }, data: { name, slug } });
  await audit(actor, "CATEGORY_UPDATE", "Category", id, { name });
  return category;
}

export async function deleteCategory(actor: Actor, id: string) {
  const c = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!c) throw AppError.notFound("Category not found");
  if (c._count.products > 0) throw AppError.conflict(`"${c.name}" still has ${c._count.products} product(s). Move them to another category first.`);
  await prisma.category.delete({ where: { id } });
  await audit(actor, "CATEGORY_DELETE", "Category", id, { name: c.name });
}
