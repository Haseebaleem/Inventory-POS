import { History } from "lucide-react";
import { useSearchParams } from "react-router";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { MovementType } from "@/types/api";
import { cn } from "@/utils/cn";
import { MovementTable } from "../components/MovementTable";
import { MOVEMENT } from "../constants";
import { useMovements } from "../hooks/useProducts";

const PAGE_SIZE = 25;

export default function StockHistoryPage() {
  useDocumentTitle("Stock history");
  const [params, setParams] = useSearchParams();
  const type = (params.get("type") as MovementType) ?? undefined;
  const page = Number(params.get("page") ?? 1);
  const { data, isLoading, isFetching, error, refetch } = useMovements({ type, page, pageSize: PAGE_SIZE });

  const set = (next: { type?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (next.type) p.set("type", next.type);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    setParams(p, { replace: true });
  };

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Stock history" description="Every unit in and out of the shop. The stock of a product is always the sum of its lines here." />
      </div>
      <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" data-tour="filters">
        {[undefined, ...(Object.keys(MOVEMENT) as MovementType[])].map((t) => (
          <button
            key={t ?? "all"}
            type="button"
            onClick={() => set({ type: t })}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              type === t ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {t ? MOVEMENT[t].label : "All"}
          </button>
        ))}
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
            <EmptyState icon={History} title="Nothing here yet" description="Deliveries, sales and corrections are listed as they happen." />
          </div>
        ) : (
          <>
            <MovementTable items={data.items} showProduct />
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={(n) => set({ type, page: n })} />
          </>
        )}
      </Card>
    </>
  );
}
