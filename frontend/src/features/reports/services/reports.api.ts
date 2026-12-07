import { api } from "@/services/api-client";
import type { AuditLog, Dashboard, Paged, SalesReport } from "@/types/api";

export const reportsApi = {
  dashboard: () => api.get<Dashboard>("/admin/reports/dashboard"),
  sales: (from: string, to: string) => api.get<SalesReport>("/admin/reports/sales", { from, to }),
  audit: (q: { action?: string; entityType?: string; userId?: string; page?: number }) =>
    api.get<Paged<AuditLog> & { entityTypes: string[] }>("/admin/audit-logs", { ...q }),
};
