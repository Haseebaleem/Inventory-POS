import { z } from "zod";
import { pageQuery } from "../utils/pagination.js";
import { email, money, optionalBool, optionalText, password } from "./common.js";

export const CURRENCIES = ["PKR", "SAR", "AED", "USD", "EUR", "GBP"] as const;

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  address: optionalText(300),
  phone: optionalText(30),
  currency: z.enum(CURRENCIES).optional(),
  taxRate: z.coerce.number().min(0).max(50).optional(),
  receiptFooter: optionalText(200),
});

export const createStaffSchema = z.object({ email, password, name: z.string().trim().min(1).max(80) });
export const resetStaffPasswordSchema = z.object({ password });

export const categorySchema = z.object({ name: z.string().trim().min(1).max(60) });

const productFields = {
  sku: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9._-]+$/, "SKU: letters, digits, . _ - only").transform((s) => s.toUpperCase()),
  barcode: z.preprocess((v) => (v === "" ? null : v), z.string().trim().regex(/^\d{6,14}$/, "Barcode: 6-14 digits").nullable().optional()),
  name: z.string().trim().min(1).max(120),
  description: optionalText(1000),
  price: money,
  costPrice: money,
  lowStockThreshold: z.coerce.number().int().min(0).max(100_000),
  categoryId: z.uuid("Choose a category"),
  active: optionalBool,
};

export const productCreateSchema = z
  .object({ ...productFields, stock: z.coerce.number().int().min(0).max(1_000_000).default(0), lowStockThreshold: productFields.lowStockThreshold.default(10) })
  .refine((p) => p.price >= p.costPrice, { path: ["price"], message: "Price is below cost" });

export const productUpdateSchema = z.object({ ...productFields, removeImage: optionalBool }).partial();

export const productListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  categoryId: z.uuid().optional(),
  status: z.enum(["all", "active", "inactive", "low", "out"]).default("all"),
  sort: z.enum(["newest", "name", "stock", "price"]).default("newest"),
  ...pageQuery,
});

export const stockAdjustSchema = z.object({
  type: z.enum(["PURCHASE", "RETURN", "ADJUSTMENT", "DAMAGE"]),
  quantity: z.coerce.number().int().min(-100_000).max(100_000).refine((v) => v !== 0, "Quantity cannot be 0"),
  reason: z.string().trim().min(1).max(200),
  notes: optionalText(500),
});

export const movementsQuery = z.object({
  productId: z.uuid().optional(),
  type: z.enum(["PURCHASE", "SALE", "RETURN", "ADJUSTMENT", "DAMAGE"]).optional(),
  ...pageQuery,
});

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const salesListQuery = z.object({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  search: z.string().trim().max(60).optional(),
  cashierId: z.uuid().optional(),
  paymentMethod: z.enum(["CASH", "CARD"]).optional(),
  status: z.enum(["COMPLETED", "REFUNDED"]).optional(),
  ...pageQuery,
});

export const reportQuery = z.object({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
});

export const auditListQuery = z.object({
  userId: z.uuid().optional(),
  action: z.string().trim().max(60).optional(),
  entityType: z.string().trim().max(60).optional(),
  ...pageQuery,
  pageSize: z.coerce.number().int().positive().max(100).default(30),
});

export const inquiryListQuery = z.object({
  status: z.enum(["NEW", "READ", "ARCHIVED"]).optional(),
  ...pageQuery,
});
export const inquiryUpdateSchema = z.object({ status: z.enum(["NEW", "READ", "ARCHIVED"]) });
