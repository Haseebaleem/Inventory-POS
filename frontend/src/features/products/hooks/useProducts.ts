import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { errorMessage } from "@/services/api-client";
import { productsApi, type ProductQuery } from "../services/products.api";

export const useProducts = (q: ProductQuery) =>
  useQuery({ queryKey: qk.products(q), queryFn: () => productsApi.list(q), placeholderData: keepPreviousData });
export const useProductCounts = () => useQuery({ queryKey: qk.productCounts, queryFn: productsApi.counts });
export const useProduct = (id: string, enabled = true) =>
  useQuery({ queryKey: qk.product(id), queryFn: () => productsApi.get(id).then((r) => r.product), enabled: enabled && Boolean(id) });
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: () => productsApi.categories().then((r) => r.categories), staleTime: 60_000 });
export const useMovements = (q: Parameters<typeof productsApi.movements>[0]) =>
  useQuery({ queryKey: qk.movements(q), queryFn: () => productsApi.movements(q), placeholderData: keepPreviousData });

/** After any catalogue change: lists, counts, the till, reports. */
function useCatalogInvalidate() {
  const qc = useQueryClient();
  return () => {
    for (const key of [qk.productsAll, qk.categories, ["pos"], ["product"], ["movements"], qk.reportsAll]) void qc.invalidateQueries({ queryKey: key });
  };
}

export function useSaveProduct(id?: string) {
  const invalidate = useCatalogInvalidate();
  return useMutation({
    mutationFn: (form: FormData) => (id ? productsApi.update(id, form) : productsApi.create(form)),
    onSuccess: ({ product }) => {
      invalidate();
      toast.success(id ? `Saved ${product.name}` : `Added ${product.name}`);
    },
  });
}

export function useDeleteProduct() {
  const invalidate = useCatalogInvalidate();
  return useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: (r) => {
      invalidate();
      if (r.deleted) toast.success("Product deleted");
      else toast.info("Product deactivated", { description: "It has sales, so it stays in the history. It no longer shows at the till." });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useAdjustStock(id: string) {
  const invalidate = useCatalogInvalidate();
  return useMutation({
    mutationFn: (body: Parameters<typeof productsApi.adjust>[1]) => productsApi.adjust(id, body),
    onSuccess: ({ product }) => {
      invalidate();
      toast.success(`Stock updated: ${product.stock} on hand`);
    },
  });
}

export function useCategoryMutations() {
  const invalidate = useCatalogInvalidate();
  const onError = (e: unknown) => toast.error(errorMessage(e));
  return {
    create: useMutation({ mutationFn: productsApi.createCategory, onSuccess: (r) => (invalidate(), toast.success(`Added ${r.category.name}`)), onError }),
    rename: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => productsApi.renameCategory(id, name),
      onSuccess: () => (invalidate(), toast.success("Category renamed")),
      onError,
    }),
    remove: useMutation({ mutationFn: productsApi.deleteCategory, onSuccess: () => (invalidate(), toast.success("Category deleted")), onError }),
  };
}
