import { z } from "zod";
import { money } from "./common.js";

export const createSaleSchema = z
  .object({
    items: z
      .array(z.object({ productId: z.uuid(), quantity: z.coerce.number().int().min(1).max(10_000) }))
      .min(1, "The cart is empty")
      .max(200),
    paymentMethod: z.enum(["CASH", "CARD"]),
    discount: z
      .object({ type: z.enum(["AMOUNT", "PERCENT"]), value: money })
      .refine((d) => d.type === "AMOUNT" || d.value <= 100, { message: "A percentage discount is at most 100" })
      .optional(),
    /** Cash sales: what the customer handed over. */
    amountTendered: money.optional(),
  })
  .refine((s) => new Set(s.items.map((i) => i.productId)).size === s.items.length, { path: ["items"], message: "A product appears twice" });

export const refundSchema = z.object({ reason: z.string().trim().min(3, "Give a reason").max(300) });

export const productSearchQuery = z.object({
  q: z.string().trim().max(60).default(""),
  categoryId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(60).default(30),
});
