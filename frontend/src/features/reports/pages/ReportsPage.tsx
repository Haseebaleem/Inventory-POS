import { Banknote, Percent, ReceiptText, RotateCcw, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { HourChart, Legend, PROFIT, REVENUE, RevenueProfitChart, ShareBars } from "@/components/charts/Charts";
import { Delta } from "@/components/common/Delta";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cn } from "@/utils/cn";
import { formatDate, formatNumber, formatPercent, isoDay } from "@/utils/format";
import { useSalesReport } from "../hooks/useReports";

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
};

const PRESETS = [
  { id: "today", label: "Today", range: () => [daysAgo(0), daysAgo(0)] },
  { id: "7d", label: "7 days", range: () => [daysAgo(6), daysAgo(0)] },
  { id: "30d", label: "30 days", range: () => [daysAgo(29), daysAgo(0)] },
  { id: "month", label: "This month", range: () => [isoDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), daysAgo(0)] },
  { id: "90d", label: "90 days", range: () => [daysAgo(89), daysAgo(0)] },
] as const;

export default function ReportsPage() {
  useDocumentTitle("Reports");
  const [params, setParams] = useSearchParams();
  const preset = params.get("range") ?? (params.get("from") ? "custom" : "30d");
  const [from, to] =
    preset === "custom"
      ? [params.get("from") ?? daysAgo(29), params.get("to") ?? daysAgo(0)]
      : (PRESETS.find((p) => p.id === preset) ?? PRESETS[2]).range();
  const { data, isLoading, isFetching, error, refetch } = useSalesReport(from, to);
  const { money } = useMoney();
  const [draft, setDraft] = useState({ from, to });
  const s = data?.summary;
  const p = data?.previous;

  const setCustom = (next: { from: string; to: string }) => {
    setDraft(next);
    if (next.from && next.to && next.from <= next.to) setParams({ from: next.from, to: next.to }, { replace: true });
  };

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Reports" description={`${formatDate(from)} – ${formatDate(to)}, compared with the same number of days before.`} />
      </div>

      <div className="mb-6 flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-elev sm:flex-row sm:items-center" data-tour="range">
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => {
                setParams({ range: pr.id }, { replace: true });
                const [f, t] = pr.range();
                setDraft({ from: f, to: t });
              }}
              className={cn("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", preset === pr.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
            >
              {pr.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <Input type="date" aria-label="From" className="h-9 w-auto" value={draft.from} max={draft.to || undefined} onChange={(e) => setCustom({ ...draft, from: e.target.value })} />
          <span className="text-muted-foreground">–</span>
          <Input type="date" aria-label="To" className="h-9 w-auto" value={draft.to} min={draft.from || undefined} max={daysAgo(0)} onChange={(e) => setCustom({ ...draft, to: e.target.value })} />
        </div>
      </div>

      <ErrorAlert error={error} onRetry={() => void refetch()} />

      <div className={cn("grid grid-cols-2 gap-3 transition-opacity lg:grid-cols-3", isFetching && !isLoading && "opacity-70")} data-tour="kpis">
        <StatCard label="Revenue" icon={Wallet} tone="brand" loading={isLoading} value={money(s?.revenue ?? 0)} hint={s && p && <Delta now={s.revenue} before={p.revenue} />} />
        <StatCard label="Profit" icon={TrendingUp} tone="success" loading={isLoading} value={money(s?.profit ?? 0)} hint={s && p && <Delta now={s.profit} before={p.profit} />} />
        <StatCard label="Margin" icon={Percent} tone="primary" loading={isLoading} value={formatPercent(s?.margin ?? 0)} hint={s && `${money(s.costOfGoods)} cost of goods`} />
        <StatCard label="Sales" icon={ReceiptText} tone="neutral" loading={isLoading} value={formatNumber(s?.sales ?? 0)} hint={s && p && <Delta now={s.sales} before={p.sales} />} />
        <StatCard label="Average sale" icon={Banknote} tone="warning" loading={isLoading} value={money(s?.averageSale ?? 0)} hint={s && `${formatNumber(s.unitsSold)} items`} />
        <StatCard label="Refunds" icon={RotateCcw} tone="danger" loading={isLoading} value={formatNumber(s?.refunds ?? 0)} hint={s && money(s.refunded)} />
      </div>

      {s && (
        <p className="num mt-3 text-xs text-muted-foreground">
          Gross {money(s.grossSales)} − discounts {money(s.discounts)} = revenue {money(s.revenue)} · tax collected {money(s.tax)} · cash taken {money(s.collected)}
        </p>
      )}

      <Card className="mt-6" data-tour="trend">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Day by day</CardTitle>
          <Legend items={[["Revenue", REVENUE], ["Profit", PROFIT]]} />
        </CardHeader>
        <CardContent>{isLoading || !data ? <Skeleton className="h-[280px]" /> : <RevenueProfitChart data={data.daily} money={money} height={280} />}</CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2" data-tour="breakdowns">
        <Card>
          <CardHeader>
            <CardTitle>Cash and card</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? (
              <ShareBars
                rows={data.byPayment.map((b) => ({ label: b.method === "CASH" ? "Cash" : "Card", value: b.total, sub: `${b.sales} sales` }))}
                format={money}
                color="var(--chart-4)"
              />
            ) : (
              <Skeleton className="h-24" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>By cashier</CardTitle>
          </CardHeader>
          <CardContent>
            {data ? <ShareBars rows={data.byCashier.map((b) => ({ label: b.name, value: b.total, sub: `${b.sales} sales` }))} format={money} color="var(--chart-3)" /> : <Skeleton className="h-24" />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>By category</CardTitle>
            <CardDescription>Revenue, with the profit each aisle made.</CardDescription>
          </CardHeader>
          <CardContent>
            {data ? (
              <ShareBars rows={data.byCategory.map((b) => ({ label: b.name, value: b.revenue, sub: `+${money(b.profit)}` }))} format={money} color="var(--chart-1)" />
            ) : (
              <Skeleton className="h-40" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Busiest hours</CardTitle>
            <CardDescription>Number of sales per hour, to plan shifts.</CardDescription>
          </CardHeader>
          <CardContent>{data ? <HourChart data={data.byHour} /> : <Skeleton className="h-[200px]" />}</CardContent>
        </Card>
      </div>

      <Card className="mt-6" data-tour="top-products">
        <CardHeader>
          <CardTitle>Best sellers</CardTitle>
        </CardHeader>
        {!data ? (
          <CardContent>
            <Skeleton className="h-48" />
          </CardContent>
        ) : !data.topProducts.length ? (
          <CardContent>
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing sold in this period.</p>
          </CardContent>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="w-10">#</TH>
                <TH>Product</TH>
                <TH className="text-right">Units</TH>
                <TH className="text-right">Revenue</TH>
                <TH className="text-right">Profit</TH>
              </TR>
            </THead>
            <TBody>
              {data.topProducts.map((t, i) => (
                <TR key={t.id}>
                  <TD className="num text-muted-foreground">{i + 1}</TD>
                  <TD>
                    <div className="font-medium">{t.name}</div>
                    <div className="num text-xs text-muted-foreground">{t.sku}</div>
                  </TD>
                  <TD className="num text-right">{formatNumber(t.units)}</TD>
                  <TD className="num text-right">{money(t.revenue)}</TD>
                  <TD className="num text-right text-success">{money(t.profit)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
