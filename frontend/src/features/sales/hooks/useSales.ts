import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { salesApi, type SalesQuery } from "../services/sales.api";

export const useSales = (q: SalesQuery) => useQuery({ queryKey: qk.sales(q), queryFn: () => salesApi.list(q), placeholderData: keepPreviousData });
export const useSale = (id: string) => useQuery({ queryKey: qk.sale(id), queryFn: () => salesApi.get(id).then((r) => r.sale) });

export function useRefund(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => salesApi.refund(id, reason),
    onSuccess: ({ sale }) => {
      qc.setQueryData(qk.sale(id), sale);
      for (const key of [qk.salesAll, qk.productsAll, ["pos"], qk.reportsAll, ["product"]]) void qc.invalidateQueries({ queryKey: key });
      toast.success(`${sale.saleNumber} refunded`, { description: "The items are back in stock." });
    },
  });
}
