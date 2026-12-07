import { api } from "@/services/api-client";
import type { Business, MyDay, PaymentMethod, PosProduct, Sale } from "@/types/api";

export interface NewSale {
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  discount?: { type: "AMOUNT" | "PERCENT"; value: number };
  amountTendered?: number;
}

export const posApi = {
  bootstrap: () => api.get<{ business: Business; categories: { id: string; name: string; products: number }[] }>("/pos/bootstrap"),
  search: (q: string, categoryId: string | undefined, signal?: AbortSignal) =>
    api.get<{ products: PosProduct[] }>("/pos/products/search", { q, categoryId, limit: 60 }, signal),
  createSale: (sale: NewSale) => api.post<{ sale: Sale }>("/pos/sales", sale),
  myDay: () => api.get<MyDay>("/pos/my-day"),
};
