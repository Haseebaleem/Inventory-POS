import { AlertTriangle, ArrowRight, Banknote, ReceiptText, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Legend, PROFIT, REVENUE, RevenueProfitChart } from "@/components/charts/Charts";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { ProductThumb } from "@/components/common/ProductThumb";
import { StatCard } from "@/components/common/StatCard";
import { PaymentBadge, SaleStatusBadge } from "@/components/common/StatusBadge";
import { Delta } from "@/components/common/Delta";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAuthStore } from "@/store/auth.store";
import { formatNumber, formatPercent, timeAgo } from "@/utils/format";
import { useDashboard } from "@/features/reports/hooks/useReports";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function DashboardPage() {
  useDocumentTitle("Dashboard");
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, error, refetch } = useDashboard();
  const { money } = useMoney();
  const navigate = useNavigate();
  const t = data?.today;
  const y = data?.yesterday;

  return (
    <>
      <div data-tour="page-header">
        <PageHeader
          eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          title={`${greeting()}, ${user?.name.split(" ")[0] ?? ""}`}
          description="How the shop is doing today, compared with yesterday at this time."
          actions={
            <Link to="/app/pos" className={buttonVariants({ variant: "brand" })}>
              <ShoppingCart /> Open the till
            </Link>
          }
        />
      </div>
      <ErrorAlert error={error} onRetry={() => void refetch()} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tour="kpis">
        <StatCard label="Revenue today" icon={Wallet} tone="brand" loading={isLoading} value={money(t?.revenue ?? 0)} hint={t && y && <Delta now={t.revenue} before={y.revenue} suffix="vs this time yesterday" />} />
        <StatCard label="Profit today" icon={TrendingUp} tone="success" loading={isLoading} value={money(t?.profit ?? 0)} hint={t && <span>{formatPercent(t.margin)} margin</span>} />
        <StatCard label="Sales" icon={ReceiptText} tone="primary" loading={isLoading} value={formatNumber(t?.sales ?? 0)} hint={t && y && <Delta now={t.sales} before={y.sales} suffix="vs this time yesterday" />} />
        <StatCard label="Average basket" icon={Banknote} tone="warning" loading={isLoading} value={money(t?.averageSale ?? 0)} hint={t && <span>{formatNumber(t.unitsSold)} items sold</span>} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" data-tour="sales-chart">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Last 14 days</CardTitle>
            <Legend items={[["Revenue", REVENUE], ["Profit", PROFIT]]} />
          </CardHeader>
          <CardContent>{isLoading || !data ? <Skeleton className="h-[260px]" /> : <RevenueProfitChart data={data.last14Days} money={money} />}</CardContent>
        </Card>

        <Card data-tour="low-stock">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-warning" /> Running low
            </CardTitle>
            {data && (
              <Link to="/app/products?status=low" className="text-xs text-primary hover:underline">
                {data.stock.lowStock + data.stock.outOfStock} products
              </Link>
            )}
          </CardHeader>
          <CardContent className="space-y-1">
            {isLoading ? (
              Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-11" />)
            ) : !data?.lowStock.length ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Every product is well stocked.</p>
            ) : (
              data.lowStock.map((p) => (
                <Link key={p.id} to={`/app/products/${p.id}`} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-accent">
                  <ProductThumb name={p.name} imageUrl={p.imageUrl} className="size-8" />
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  <Badge tone={p.stock <= 0 ? "danger" : "warning"}>{p.stock <= 0 ? "Out" : `${p.stock} left`}</Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card data-tour="top-products">
          <CardHeader>
            <CardTitle>Best sellers · 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-56" />
            ) : !data?.topProducts.length ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <ol className="space-y-2.5">
                {data.topProducts.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3 text-sm">
                    <span className="num grid size-6 shrink-0 place-items-center rounded-md bg-muted text-xs text-muted-foreground">{i + 1}</span>
                    <Link to={`/app/products/${p.id}`} className="min-w-0 flex-1 truncate hover:underline">
                      {p.name}
                    </Link>
                    <span className="num text-xs text-muted-foreground">{formatNumber(p.units)} sold</span>
                    <span className="num w-24 text-right text-xs font-medium text-success">+{money(p.profit)}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2" data-tour="recent-sales">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Latest sales</CardTitle>
            <Link to="/app/sales" className="flex items-center gap-1 text-xs text-primary hover:underline">
              All sales <ArrowRight className="size-3" />
            </Link>
          </CardHeader>
          {isLoading ? (
            <CardContent>
              <Skeleton className="h-56" />
            </CardContent>
          ) : !data?.recentSales.length ? (
            <CardContent>
              <EmptyState icon={ReceiptText} title="No sales yet" description="Sales from every till show here as they happen." />
            </CardContent>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Sale</TH>
                  <TH className="hidden sm:table-cell">Cashier</TH>
                  <TH className="hidden md:table-cell">Payment</TH>
                  <TH className="text-right">Total</TH>
                </TR>
              </THead>
              <TBody>
                {data.recentSales.map((s) => (
                  <TR key={s.id} className="cursor-pointer" onClick={() => navigate(`/app/sales/${s.id}`)}>
                    <TD>
                      <Link to={`/app/sales/${s.id}`} className="num font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                        {s.saleNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground">{timeAgo(s.createdAt)}</div>
                    </TD>
                    <TD className="hidden sm:table-cell">{s.cashier.name}</TD>
                    <TD className="hidden md:table-cell">
                      <span className="flex gap-1.5">
                        <PaymentBadge method={s.paymentMethod} />
                        {s.status === "REFUNDED" && <SaleStatusBadge status={s.status} />}
                      </span>
                    </TD>
                    <TD className="num text-right font-medium">{money(s.total)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </div>

      {data && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Stock at cost" value={money(data.stock.costValue)} hint={`${formatNumber(data.stock.products)} active products`} />
          <StatCard label="Stock at retail" value={money(data.stock.retailValue)} hint={`${money(data.stock.retailValue - data.stock.costValue)} potential profit`} />
          <StatCard label="Low stock" value={formatNumber(data.stock.lowStock)} tone="warning" icon={AlertTriangle} />
          <StatCard label="Out of stock" value={formatNumber(data.stock.outOfStock)} tone="danger" icon={AlertTriangle} />
        </div>
      )}
    </>
  );
}
