import { Download, ReceiptText, Search, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { PaymentBadge, SaleStatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useStaff } from "@/features/staff/hooks/useStaff";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { errorMessage } from "@/services/api-client";
import { useAuthStore } from "@/store/auth.store";
import type { PaymentMethod, SaleStatus } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDateTime, formatNumber } from "@/utils/format";
import { salesApi, type SalesQuery } from "../services/sales.api";
import { useSales } from "../hooks/useSales";

const PAGE_SIZE = 20;

export default function SalesPage() {
  useDocumentTitle("Sales");
  const owner = useAuthStore((s) => s.user?.role === "OWNER");
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebouncedValue(search.trim(), 300);
  const filters: Omit<SalesQuery, "page" | "pageSize"> = {
    search: q || undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    paymentMethod: (params.get("payment") as PaymentMethod) ?? undefined,
    status: (params.get("status") as SaleStatus) ?? undefined,
    cashierId: params.get("cashier") ?? undefined,
  };
  const page = Number(params.get("page") ?? 1);
  const { data, isLoading, isFetching, error, refetch } = useSales({ ...filters, page, pageSize: PAGE_SIZE });
  const staff = useStaff(owner);
  const { money } = useMoney();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };
  const filtered = Boolean(q || filters.from || filters.to || filters.paymentMethod || filters.status || filters.cashierId);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await salesApi.exportCsv(filters);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div data-tour="page-header">
        <PageHeader
          title="Sales"
          description={owner ? "Every sale from every till." : "The sales you rang up."}
          actions={
            <span data-tour="page-actions">
              <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={!data?.total}>
                <Download /> Export CSV
              </Button>
            </span>
          }
        />
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_auto]" data-tour="filters">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (page !== 1) set("page");
            }}
            placeholder="Sale number, e.g. S-20261207-00012"
            className="pl-9"
            aria-label="Search by sale number"
          />
        </div>
        <Input type="date" aria-label="From date" value={filters.from ?? ""} onChange={(e) => set("from", e.target.value)} />
        <Input type="date" aria-label="To date" value={filters.to ?? ""} onChange={(e) => set("to", e.target.value)} />
        <Select
          aria-label="Payment"
          value={filters.paymentMethod ?? "all"}
          onChange={(v) => set("payment", v === "all" ? undefined : v)}
          options={[
            { value: "all", label: "Any payment" },
            { value: "CASH", label: "Cash" },
            { value: "CARD", label: "Card" },
          ]}
        />
        {owner ? (
          <Select
            aria-label="Cashier"
            value={filters.cashierId ?? "all"}
            onChange={(v) => set("cashier", v === "all" ? undefined : v)}
            options={[{ value: "all", label: "Every cashier" }, ...(staff.data ?? []).map((s) => ({ value: s.id, label: s.name }))]}
          />
        ) : (
          <Select
            aria-label="Status"
            value={filters.status ?? "all"}
            onChange={(v) => set("status", v === "all" ? undefined : v)}
            options={[
              { value: "all", label: "Any status" },
              { value: "COMPLETED", label: "Completed" },
              { value: "REFUNDED", label: "Refunded" },
            ]}
          />
        )}
        {filtered && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setParams({}, { replace: true });
            }}
          >
            <X /> Clear
          </Button>
        )}
      </div>

      <ErrorAlert error={error} onRetry={() => void refetch()} />

      {data && data.total > 0 && (
        <p className="num mb-3 text-sm text-muted-foreground">
          {formatNumber(data.total)} sale{data.total === 1 ? "" : "s"} · completed total <span className="font-medium text-foreground">{money(data.completedTotal)}</span>
        </p>
      )}

      <Card className={cn("overflow-hidden transition-opacity", isFetching && !isLoading && "opacity-70")} data-tour="list">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <div className="p-4">
            <EmptyState
              icon={ReceiptText}
              title={filtered ? "No sale matches these filters" : "No sales yet"}
              description={filtered ? "Try a wider date range or clear the filters." : "Sales appear here as soon as they are rung up at the till."}
              action={!filtered && <Link to="/app/pos" className="text-sm font-medium text-primary hover:underline">Open the till</Link>}
            />
          </div>
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Sale</TH>
                  <TH className="hidden md:table-cell">Date</TH>
                  {owner && <TH className="hidden lg:table-cell">Cashier</TH>}
                  <TH className="hidden sm:table-cell">Items</TH>
                  <TH>Payment</TH>
                  <TH className="text-right">Total</TH>
                </TR>
              </THead>
              <TBody>
                {data.items.map((s) => (
                  <TR key={s.id} className="cursor-pointer" onClick={() => navigate(`/app/sales/${s.id}`)}>
                    <TD>
                      <Link to={`/app/sales/${s.id}`} className="num font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                        {s.saleNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground md:hidden">{formatDateTime(s.createdAt)}</div>
                    </TD>
                    <TD className="hidden whitespace-nowrap text-muted-foreground md:table-cell">{formatDateTime(s.createdAt)}</TD>
                    {owner && <TD className="hidden lg:table-cell">{s.cashier.name}</TD>}
                    <TD className="num hidden sm:table-cell">{s._count?.items ?? s.items?.length ?? 0}</TD>
                    <TD>
                      <span className="flex flex-wrap gap-1.5">
                        <PaymentBadge method={s.paymentMethod} />
                        {s.status === "REFUNDED" && <SaleStatusBadge status={s.status} />}
                      </span>
                    </TD>
                    <TD className={cn("num text-right font-medium", s.status === "REFUNDED" && "text-muted-foreground line-through")}>{money(s.total)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={(p) => set("page", String(p))} />
          </>
        )}
      </Card>
    </>
  );
}
