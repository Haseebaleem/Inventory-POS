import { Download, MoreHorizontal, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { ProductThumb } from "@/components/common/ProductThumb";
import { StockBadge } from "@/components/common/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { errorMessage } from "@/services/api-client";
import type { Product } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatNumber, formatPercent } from "@/utils/format";
import { useCategories, useDeleteProduct, useProductCounts, useProducts } from "../hooks/useProducts";
import { productsApi, type ProductQuery } from "../services/products.api";

const PAGE_SIZE = 20;
type Status = NonNullable<ProductQuery["status"]>;
const CHIPS: { id: Status; label: string; tone?: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "low", label: "Low stock", tone: "text-warning" },
  { id: "out", label: "Out of stock", tone: "text-danger" },
  { id: "inactive", label: "Inactive" },
];

export default function ProductsPage() {
  useDocumentTitle("Products");
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebouncedValue(search.trim(), 300);
  const status = (params.get("status") as Status) ?? "all";
  const categoryId = params.get("category") ?? undefined;
  const sort = (params.get("sort") as ProductQuery["sort"]) ?? "newest";
  const page = Number(params.get("page") ?? 1);
  const { data, isLoading, isFetching, error, refetch } = useProducts({ search: q || undefined, status, categoryId, sort, page, pageSize: PAGE_SIZE });
  const counts = useProductCounts();
  const categories = useCategories();
  const del = useDeleteProduct();
  const { money } = useMoney();
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [exporting, setExporting] = useState(false);

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await productsApi.exportCsv();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const filtered = Boolean(q || categoryId || status !== "all");

  return (
    <>
      <div data-tour="page-header">
        <PageHeader
          title="Products"
          description="Your catalogue: prices, stock and margins."
          actions={
            <span className="flex gap-2" data-tour="page-actions">
              <Button variant="outline" onClick={exportCsv} loading={exporting}>
                <Download /> Export
              </Button>
              <Link to="/app/products/new" className={buttonVariants({ variant: "brand" })}>
                <Plus /> Add product
              </Link>
            </span>
          }
        />
      </div>

      <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" data-tour="status-chips">
        {CHIPS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => set("status", c.id === "all" ? undefined : c.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              status === c.id ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {c.label}
            <span className={cn("num text-xs", status !== c.id && c.tone)}>{counts.data ? formatNumber(counts.data[c.id]) : "·"}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_180px]" data-tour="filters">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (page !== 1) set("page");
            }}
            placeholder="Name, SKU or barcode"
            className="pl-9"
            aria-label="Search products"
          />
        </div>
        <Select
          aria-label="Category"
          value={categoryId ?? "all"}
          onChange={(v) => set("category", v === "all" ? undefined : v)}
          options={[{ value: "all", label: "All categories" }, ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))]}
        />
        <Select
          aria-label="Sort"
          value={sort}
          onChange={(v) => set("sort", v === "newest" ? undefined : v)}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "name", label: "Name A–Z" },
            { value: "stock", label: "Lowest stock first" },
            { value: "price", label: "Highest price first" },
          ]}
        />
      </div>

      <ErrorAlert error={error} onRetry={() => void refetch()} />

      <Card className={cn("overflow-hidden transition-opacity", isFetching && !isLoading && "opacity-70")} data-tour="list">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <div className="p-4">
            <EmptyState
              icon={Package}
              title={filtered ? "No product matches" : "No products yet"}
              description={filtered ? "Try another search or clear the filters." : "Add your first product to start selling."}
              action={
                !filtered && (
                  <Link to="/app/products/new" className={buttonVariants({ size: "sm" })}>
                    <Plus /> Add product
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Product</TH>
                  <TH className="hidden lg:table-cell">Category</TH>
                  <TH className="text-right">Price</TH>
                  <TH className="hidden text-right md:table-cell">Margin</TH>
                  <TH>Stock</TH>
                  <TH className="w-10">
                    <span className="sr-only">Actions</span>
                  </TH>
                </TR>
              </THead>
              <TBody>
                {data.items.map((p) => {
                  const margin = Number(p.price) > 0 ? ((Number(p.price) - Number(p.costPrice)) / Number(p.price)) * 100 : 0;
                  return (
                    <TR key={p.id} className={cn("cursor-pointer", !p.active && "opacity-60")} onClick={() => navigate(`/app/products/${p.id}`)}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <ProductThumb name={p.name} imageUrl={p.imageUrl} />
                          <div className="min-w-0">
                            <Link to={`/app/products/${p.id}`} className="block truncate font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                              {p.name}
                            </Link>
                            <div className="num truncate text-xs text-muted-foreground">
                              {p.sku}
                              {p.barcode && ` · ${p.barcode}`}
                            </div>
                          </div>
                        </div>
                      </TD>
                      <TD className="hidden text-muted-foreground lg:table-cell">{p.category.name}</TD>
                      <TD className="num text-right font-medium whitespace-nowrap">{money(p.price)}</TD>
                      <TD className={cn("num hidden text-right md:table-cell", margin < 10 ? "text-warning" : "text-muted-foreground")}>{formatPercent(margin)}</TD>
                      <TD>
                        <StockBadge stock={p.stock} threshold={p.lowStockThreshold} active={p.active} />
                      </TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`} />}>
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/app/products/${p.id}`)}>
                              <Package /> Open
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/app/products/${p.id}/edit`)}>
                              <Pencil /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setToDelete(p)} danger>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={(n) => set("page", String(n))} />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete ${toDelete?.name ?? "product"}?`}
        description="A product that was never sold is deleted for good. One with sales is switched off instead, so its history stays."
        confirmLabel="Delete"
        danger
        loading={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </>
  );
}
