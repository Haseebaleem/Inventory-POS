import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { qk } from "@/constants/query-keys";
import { reportsApi } from "../services/reports.api";

export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: reportsApi.dashboard, refetchInterval: 60_000 });
export const useSalesReport = (from: string, to: string) =>
  useQuery({ queryKey: qk.report(from, to), queryFn: () => reportsApi.sales(from, to), placeholderData: keepPreviousData });
export const useAuditLog = (q: Parameters<typeof reportsApi.audit>[0]) =>
  useQuery({ queryKey: qk.audit(q), queryFn: () => reportsApi.audit(q), placeholderData: keepPreviousData });
