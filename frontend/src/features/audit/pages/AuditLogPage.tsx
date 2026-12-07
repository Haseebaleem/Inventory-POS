import { ScrollText } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { AuditLog } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format";
import { useAuditLog } from "@/features/reports/hooks/useReports";

const ACTIONS: Record<string, { label: string; tone: "success" | "danger" | "info" | "warning" | "neutral" | "primary" }> = {
  AUTH_LOGIN: { label: "Signed in", tone: "neutral" },
  SALE_CREATE: { label: "Sale", tone: "success" },
  SALE_REFUND: { label: "Refund", tone: "danger" },
  PRODUCT_CREATE: { label: "Product added", tone: "primary" },
  PRODUCT_UPDATE: { label: "Product edited", tone: "info" },
  PRODUCT_DEACTIVATE: { label: "Product switched off", tone: "warning" },
  PRODUCT_DELETE: { label: "Product deleted", tone: "danger" },
  STOCK_ADJUST: { label: "Stock changed", tone: "warning" },
  CATEGORY_CREATE: { label: "Category added", tone: "primary" },
  CATEGORY_UPDATE: { label: "Category renamed", tone: "info" },
  CATEGORY_DELETE: { label: "Category deleted", tone: "danger" },
  STAFF_CREATE: { label: "Cashier added", tone: "primary" },
  STAFF_SUSPEND: { label: "Cashier suspended", tone: "warning" },
  STAFF_UNSUSPEND: { label: "Cashier restored", tone: "success" },
  STAFF_PASSWORD_RESET: { label: "Password reset", tone: "warning" },
  STAFF_DELETE: { label: "Cashier removed", tone: "danger" },
  STAFF_SOFT_DELETE: { label: "Cashier removed (kept)", tone: "danger" },
  BUSINESS_UPDATE: { label: "Shop settings", tone: "info" },
  PASSWORD_CHANGE: { label: "Password changed", tone: "neutral" },
  PROFILE_UPDATE: { label: "Name changed", tone: "neutral" },
  INQUIRY_STATUS: { label: "Message filed", tone: "neutral" },
  INQUIRY_DELETE: { label: "Message deleted", tone: "neutral" },
};

/** A short, readable line from the metadata each action stores. */
function describe(log: AuditLog) {
  const m = (log.metadata ?? {}) as Record<string, unknown>;
  const parts: string[] = [];
  for (const key of ["saleNumber", "name", "sku", "email", "reason", "type", "quantity", "stock", "total"]) {
    const v = m[key];
    if (v !== undefined && v !== null && v !== "") parts.push(key === "quantity" && typeof v === "number" && v > 0 ? `+${v}` : key === "stock" ? `stock ${String(v)}` : String(v));
  }
  if (!parts.length && Array.isArray(m.fields)) parts.push((m.fields as string[]).join(", "));
  return parts.join(" · ");
}


export default function AuditLogPage() {
  useDocumentTitle("Audit log");
  const [action, setAction] = useState<string>();
  const [entityType, setEntityType] = useState<string>();
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, error, refetch } = useAuditLog({ action, entityType, page });

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Audit log" description="Who did what and when: sign-ins, sales, refunds, price, stock and staff changes." />
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:max-w-xl" data-tour="filters">
        <Select
          aria-label="Action"
          value={action ?? "all"}
          onChange={(v) => {
            setAction(v === "all" ? undefined : v);
            setPage(1);
          }}
          options={[{ value: "all", label: "Every action" }, ...Object.entries(ACTIONS).map(([value, a]) => ({ value, label: a.label }))]}
        />
        <Select
          aria-label="Record"
          value={entityType ?? "all"}
          onChange={(v) => {
            setEntityType(v === "all" ? undefined : v);
            setPage(1);
          }}
          options={[{ value: "all", label: "Every record" }, ...(data?.entityTypes ?? []).map((t) => ({ value: t, label: t }))]}
        />
      </div>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      <Card className={cn("overflow-hidden transition-opacity", isFetching && !isLoading && "opacity-70")} data-tour="list">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <div className="p-4">
            <EmptyState icon={ScrollText} title="Nothing recorded" description="Try another filter." />
          </div>
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>When</TH>
                  <TH>Who</TH>
                  <TH>What</TH>
                  <TH className="hidden md:table-cell">Details</TH>
                  <TH className="hidden lg:table-cell">IP</TH>
                </TR>
              </THead>
              <TBody>
                {data.items.map((l) => {
                  const a = ACTIONS[l.action] ?? { label: l.action, tone: "neutral" as const };
                  return (
                    <TR key={l.id}>
                      <TD className="whitespace-nowrap text-muted-foreground">{formatDateTime(l.createdAt)}</TD>
                      <TD>
                        <div className="font-medium">{l.user?.name ?? "System"}</div>
                        {l.user && <div className="text-xs text-muted-foreground">{l.user.email}</div>}
                      </TD>
                      <TD>
                        <Badge tone={a.tone}>{a.label}</Badge>
                      </TD>
                      <TD className="hidden max-w-sm truncate text-muted-foreground md:table-cell">{describe(l)}</TD>
                      <TD className="num hidden text-xs text-muted-foreground lg:table-cell">{l.ipAddress ?? "—"}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
