import { ArrowLeft, Boxes, History, Pencil, Percent, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { ProductThumb } from "@/components/common/ProductThumb";
import { StatCard } from "@/components/common/StatCard";
import { StockBadge } from "@/components/common/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { formatDate, formatNumber, formatPercent } from "@/utils/format";
import { AdjustStockDialog } from "../components/AdjustStockDialog";
import { MovementTable } from "../components/MovementTable";
import { useMovements, useProduct } from "../hooks/useProducts";

const PAGE_SIZE = 15;

export default function ProductDetailPage() {
  const { id = "" } = useParams();
  const { data: p, isLoading, error, refetch } = useProduct(id);
  useDocumentTitle(p?.name ?? "Product");
  const [page, setPage] = useState(1);
  const movements = useMovements({ productId: id, page, pageSize: PAGE_SIZE });
  const { money } = useMoney();
  const [adjusting, setAdjusting] = useState(false);

  const price = Number(p?.price ?? 0);
  const cost = Number(p?.costPrice ?? 0);
  const margin = price > 0 ? ((price - cost) / price) * 100 : 0;

  return (
    <>
      <Link to="/app/products" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All products
      </Link>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {isLoading || !p ? (
        !error && <Skeleton className="h-96" />
      ) : (
        <>
          <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-start">
            <ProductThumb name={p.name} imageUrl={p.imageUrl} className="size-20 rounded-xl" />
            <div className="min-w-0 flex-1">
              <PageHeader
                eyebrow={p.category?.name}
                title={p.name}
                description={
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="num">{p.sku}</span>
                    {p.barcode && <span className="num">· {p.barcode}</span>}
                    <StockBadge stock={p.stock} threshold={p.lowStockThreshold} active={p.active} />
                  </span>
                }
                actions={
                  <>
                    <Link to={`/app/products/${p.id}/edit`} className={buttonVariants({ variant: "outline" })}>
                      <Pencil /> Edit
                    </Link>
                    <Button onClick={() => setAdjusting(true)} data-tour="adjust-stock">
                      <Boxes /> Adjust stock
                    </Button>
                  </>
                }
              />
            </div>
          </div>
          {p.description && <p className="-mt-3 mb-6 max-w-2xl text-sm text-muted-foreground">{p.description}</p>}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tour="product-stats">
            <StatCard label="Sold · 30 days" icon={TrendingUp} tone="primary" value={formatNumber(p.sold30d)} hint={`${money(p.revenue30d)} revenue`} />
            <StatCard label="Price" icon={Wallet} tone="brand" value={money(price)} hint={`Cost ${money(cost)}`} />
            <StatCard label="Margin" icon={Percent} tone={margin < 10 ? "warning" : "success"} value={formatPercent(margin)} hint={`${money(price - cost)} per unit`} />
            <StatCard label="On hand" icon={Boxes} tone={p.stock <= p.lowStockThreshold ? "warning" : "neutral"} value={formatNumber(p.stock)} hint={`${money(p.stock * cost)} at cost · warn at ${p.lowStockThreshold}`} />
          </div>

          <Card className="mt-6 overflow-hidden" data-tour="movements">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <History className="size-4 text-primary" /> Stock history
              </CardTitle>
              <span className="text-xs text-muted-foreground">Added {formatDate(p.createdAt)}</span>
            </CardHeader>
            {movements.isLoading ? (
              <div className="p-5 pt-0">
                <Skeleton className="h-40" />
              </div>
            ) : !movements.data?.items.length ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No stock movements yet.</p>
            ) : (
              <>
                <MovementTable items={movements.data.items} />
                <Pagination page={page} pageSize={PAGE_SIZE} total={movements.data.total} onPage={setPage} />
              </>
            )}
          </Card>

          <AdjustStockDialog product={p} open={adjusting} onOpenChange={setAdjusting} />
        </>
      )}
    </>
  );
}
