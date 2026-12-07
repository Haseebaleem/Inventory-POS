import type { Request, Response } from "express";
import { queryOf } from "../middleware/validate.js";
import * as business from "../services/business.service.js";
import * as categories from "../services/category.service.js";
import * as inquiries from "../services/inquiry.service.js";
import * as products from "../services/product.service.js";
import * as reports from "../services/report.service.js";
import * as staff from "../services/staff.service.js";
import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { paged, skipTake } from "../utils/pagination.js";
import { AppError } from "../utils/errors.js";
import { actorOf, idOf } from "./helpers.js";

// Business
export const getBusiness = async (_req: Request, res: Response) => void res.json({ business: await business.getBusiness() });
export const updateBusiness = async (req: Request, res: Response) => void res.json({ business: await business.updateBusiness(actorOf(req), req.body) });
export const uploadLogo = async (req: Request, res: Response) => {
  if (!req.file) throw AppError.badRequest("Choose an image");
  res.json({ business: await business.setLogo(actorOf(req), req.file.buffer) });
};
export const removeLogo = async (req: Request, res: Response) => void res.json({ business: await business.setLogo(actorOf(req), null) });

// Staff
export const listStaff = async (_req: Request, res: Response) => void res.json({ staff: await staff.listStaff() });
export const createStaff = async (req: Request, res: Response) => void res.status(201).json({ staff: await staff.createStaff(actorOf(req), req.body) });
export const suspendStaff = async (req: Request, res: Response) => void res.json({ staff: await staff.setSuspended(actorOf(req), idOf(req), true) });
export const unsuspendStaff = async (req: Request, res: Response) => void res.json({ staff: await staff.setSuspended(actorOf(req), idOf(req), false) });
export const resetStaffPassword = async (req: Request, res: Response) => {
  await staff.resetPassword(actorOf(req), idOf(req), req.body.password);
  res.json({ ok: true });
};
export const deleteStaff = async (req: Request, res: Response) => void res.json(await staff.deleteStaff(actorOf(req), idOf(req)));

// Categories
export const listCategories = async (_req: Request, res: Response) => void res.json({ categories: await categories.listCategories() });
export const createCategory = async (req: Request, res: Response) => void res.status(201).json({ category: await categories.createCategory(actorOf(req), req.body.name) });
export const updateCategory = async (req: Request, res: Response) => void res.json({ category: await categories.updateCategory(actorOf(req), idOf(req), req.body.name) });
export const deleteCategory = async (req: Request, res: Response) => {
  await categories.deleteCategory(actorOf(req), idOf(req));
  res.json({ deleted: true });
};

// Products
export const listProducts = async (_req: Request, res: Response) => void res.json(await products.listProducts(queryOf(res)));
export const productCounts = async (_req: Request, res: Response) => void res.json(await products.productCounts());
export const getProduct = async (req: Request, res: Response) => void res.json({ product: await products.getProduct(idOf(req)) });
export const createProduct = async (req: Request, res: Response) =>
  void res.status(201).json({ product: await products.createProduct(actorOf(req), req.body, req.file?.buffer) });
export const updateProduct = async (req: Request, res: Response) => {
  const { removeImage, ...input } = req.body as Record<string, unknown> & { removeImage?: boolean };
  res.json({ product: await products.updateProduct(actorOf(req), idOf(req), input, req.file?.buffer, removeImage === true) });
};
export const deleteProduct = async (req: Request, res: Response) => void res.json(await products.deleteProduct(actorOf(req), idOf(req)));
export const adjustStock = async (req: Request, res: Response) => void res.json(await products.adjustStock(actorOf(req), idOf(req), req.body));
export const listMovements = async (_req: Request, res: Response) => void res.json(await products.listMovements(queryOf(res)));
export const exportProducts = async (_req: Request, res: Response) => {
  res.attachment(`products-${new Date().toISOString().slice(0, 10)}.csv`).type("text/csv").send(await reports.productsCsv());
};

// Reports
export const dashboard = async (_req: Request, res: Response) => void res.json(await reports.dashboard());
export const salesReport = async (_req: Request, res: Response) => {
  const q = queryOf<{ from?: string; to?: string }>(res);
  res.json(await reports.salesReport(q.from, q.to));
};

// Audit log
export const listAuditLogs = async (_req: Request, res: Response) => {
  const q = queryOf<{ userId?: string; action?: string; entityType?: string; page: number; pageSize: number }>(res);
  const where: Prisma.AuditLogWhereInput = {
    ...(q.userId ? { userId: q.userId } : {}),
    ...(q.action ? { action: { contains: q.action.toUpperCase() } } : {}),
    ...(q.entityType ? { entityType: q.entityType } : {}),
  };
  const [items, total, actions] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true, email: true } } }, ...skipTake(q.page, q.pageSize) }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
  ]);
  res.json({ ...paged(items, total, q.page, q.pageSize), entityTypes: actions.map((a) => a.entityType) });
};

// Contact inbox
export const listInquiries = async (_req: Request, res: Response) => void res.json(await inquiries.listInquiries(queryOf(res)));
export const updateInquiry = async (req: Request, res: Response) => void res.json({ inquiry: await inquiries.setInquiryStatus(actorOf(req), idOf(req), req.body.status) });
export const deleteInquiry = async (req: Request, res: Response) => {
  await inquiries.deleteInquiry(actorOf(req), idOf(req));
  res.json({ deleted: true });
};
