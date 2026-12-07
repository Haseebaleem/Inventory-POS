import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@/constants/query-keys";
import { useAuthStore } from "@/store/auth.store";
import { formatMoney } from "@/utils/format";
import { posApi, type NewSale } from "../services/pos.api";

/** Shop details and categories; every signed-in page uses the currency from here. */
export const useBootstrap = () => {
  const token = useAuthStore((s) => s.token);
  return useQuery({ queryKey: qk.bootstrap, queryFn: posApi.bootstrap, enabled: Boolean(token), staleTime: 5 * 60_000 });
};

/** Formats money in the shop's currency. */
export function useMoney() {
  const currency = useBootstrap().data?.business.currency ?? "PKR";
  return {
    currency,
    money: (v: string | number | null | undefined) => formatMoney(v, currency),
    compact: (v: string | number | null | undefined) => formatMoney(v, currency, { compact: true }),
  };
}

export const usePosSearch = (q: string, categoryId?: string) =>
  useQuery({
    queryKey: qk.posSearch(q, categoryId),
    queryFn: ({ signal }) => posApi.search(q, categoryId, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

export const useMyDay = () => useQuery({ queryKey: qk.myDay, queryFn: posApi.myDay, staleTime: 30_000 });

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sale: NewSale) => posApi.createSale(sale),
    onSuccess: () => {
      // Stock and totals changed everywhere.
      void qc.invalidateQueries({ queryKey: ["pos", "search"] });
      void qc.invalidateQueries({ queryKey: qk.myDay });
      void qc.invalidateQueries({ queryKey: qk.salesAll });
      void qc.invalidateQueries({ queryKey: qk.productsAll });
      void qc.invalidateQueries({ queryKey: qk.reportsAll });
    },
  });
}
