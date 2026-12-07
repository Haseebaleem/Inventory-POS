import { api } from "@/services/api-client";
import type { Business } from "@/types/api";

export type BusinessInput = Partial<Pick<Business, "name" | "address" | "phone" | "currency" | "receiptFooter">> & { taxRate?: number };

export const settingsApi = {
  get: () => api.get<{ business: Business }>("/admin/business"),
  update: (body: BusinessInput) => api.patch<{ business: Business }>("/admin/business", body),
  uploadLogo: (file: File) => {
    const form = new FormData();
    form.append("logo", file);
    return api.upload<{ business: Business }>("POST", "/admin/business/logo", form);
  },
  removeLogo: () => api.delete<{ business: Business }>("/admin/business/logo"),
};
