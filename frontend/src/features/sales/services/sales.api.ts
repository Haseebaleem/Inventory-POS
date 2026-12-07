import { api } from "@/services/api-client";
import type { PaymentMethod, Sale, SalesPage, SaleStatus } from "@/types/api";

export interface SalesQuery {
  from?: string;
  to?: string;
  search?: string;
  cashierId?: string;
  paymentMethod?: PaymentMethod;
  status?: SaleStatus;
  page?: number;
  pageSize?: number;
}

export const salesApi = {
  list: (q: SalesQuery) => api.get<SalesPage>("/pos/sales", { ...q }),
  get: (id: string) => api.get<{ sale: Sale }>(`/pos/sales/${id}`),
  refund: (id: string, reason: string) => api.post<{ sale: Sale }>(`/pos/sales/${id}/refund`, { reason }),
  exportCsv: (q: Omit<SalesQuery, "page" | "pageSize">) => api.download("/pos/sales/export", { ...q }),
};
