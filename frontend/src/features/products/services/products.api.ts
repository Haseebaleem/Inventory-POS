import { api } from "@/services/api-client";
import type { Category, MovementType, Paged, Product, ProductCounts, ProductDetail, StockMovement } from "@/types/api";

export interface ProductQuery {
  search?: string;
  categoryId?: string;
  status?: "all" | "active" | "inactive" | "low" | "out";
  sort?: "newest" | "name" | "stock" | "price";
  page?: number;
  pageSize?: number;
}

export const productsApi = {
  list: (q: ProductQuery) => api.get<Paged<Product & { category: { id: string; name: string } }>>("/admin/products", { ...q }),
  counts: () => api.get<ProductCounts>("/admin/products/counts"),
  get: (id: string) => api.get<{ product: ProductDetail }>(`/admin/products/${id}`),
  create: (form: FormData) => api.upload<{ product: Product }>("POST", "/admin/products", form),
  update: (id: string, form: FormData) => api.upload<{ product: Product }>("PATCH", `/admin/products/${id}`, form),
  remove: (id: string) => api.delete<{ deleted: boolean; deactivated: boolean }>(`/admin/products/${id}`),
  adjust: (id: string, body: { type: Exclude<MovementType, "SALE">; quantity: number; reason: string; notes?: string }) =>
    api.post<{ product: Product; movement: StockMovement }>(`/admin/products/${id}/stock`, body),
  exportCsv: () => api.download("/admin/products/export"),
  movements: (q: { productId?: string; type?: MovementType; page?: number; pageSize?: number }) => api.get<Paged<StockMovement>>("/admin/stock-movements", { ...q }),
  categories: () => api.get<{ categories: Category[] }>("/admin/categories"),
  createCategory: (name: string) => api.post<{ category: Category }>("/admin/categories", { name }),
  renameCategory: (id: string, name: string) => api.patch<{ category: Category }>(`/admin/categories/${id}`, { name }),
  deleteCategory: (id: string) => api.delete<{ deleted: true }>(`/admin/categories/${id}`),
};
