import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DayPoint } from "@/types/api";

const tick = { className: "chart-tick" };
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const dayLabel = new Intl.DateTimeFormat("en-GB", { month: "short", day: "numeric", timeZone: "UTC" });

type Row = Record<string, string | number>;

function ChartTooltip({ active, payload, label, lines }: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Row }>;
  label?: string | number;
  lines: (row: Row) => [string, string, string?][];
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-elev">
      <p className="mb-1 font-medium">{label}</p>
      {lines(row).map(([name, value, color]) => (
        <p key={name} className="num flex items-center gap-2 text-muted-foreground">
          {color && <span className="size-2 rounded-sm" style={{ background: color }} />}
          <span>{name}</span>
          <span className="ml-auto pl-3 font-medium text-foreground">{value}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {items.map(([label, color]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: color }} /> {label}
        </span>
      ))}
    </div>
  );
}

export const REVENUE = "var(--chart-1)";
export const PROFIT = "var(--chart-2)";

/** Revenue and profit per day, side by side. */
export function RevenueProfitChart({ data, money, height = 260 }: { data: DayPoint[]; money: (v: number) => string; height?: number }) {
  const rows = data.map((d) => ({ label: dayLabel.format(new Date(`${d.date.slice(0, 10)}T00:00:00Z`)), revenue: d.revenue, profit: d.profit, sales: d.sales }));
  return (
    <div className="chart" style={{ height }} role="img" aria-label="Revenue and profit per day">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="18%" barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
          <YAxis tick={tick} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => compact.format(v)} />
          <Tooltip
            cursor={{ className: "chart-cursor" }}
            content={(p) => (
              <ChartTooltip
                {...p}
                lines={(r) => [
                  ["Revenue", money(Number(r.revenue)), REVENUE],
                  ["Profit", money(Number(r.profit)), PROFIT],
                  ["Sales", String(r.sales)],
                ]}
              />
            )}
          />
          <Bar dataKey="revenue" fill={REVENUE} radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="profit" fill={PROFIT} radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Sales per hour of the day (shop hours only). */
export function HourChart({ data, height = 200 }: { data: { hour: number; sales: number }[]; height?: number }) {
  const byHour = new Map(data.map((d) => [d.hour, d.sales]));
  const hours = data.length ? data.map((d) => d.hour) : [9, 21];
  const from = Math.min(...hours);
  const to = Math.max(...hours);
  const rows = Array.from({ length: to - from + 1 }, (_, i) => {
    const h = from + i;
    return { label: `${String(h).padStart(2, "0")}:00`, sales: byHour.get(h) ?? 0 };
  });
  return (
    <div className="chart text-chart-3" style={{ height }} role="img" aria-label="Sales by hour of day">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap={3}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={tick} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
          <Tooltip cursor={{ className: "chart-cursor" }} content={(p) => <ChartTooltip {...p} lines={(r) => [["Sales", String(r.sales)]]} />} />
          <Bar dataKey="sales" fill="currentColor" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A labelled list of horizontal bars (share of a total), no chart library needed. */
export function ShareBars({ rows, format, color = "var(--chart-1)" }: { rows: { label: string; value: number; sub?: string }[]; format: (v: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">Nothing sold in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="num shrink-0 font-medium">
              {format(r.value)}
              {r.sub && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{r.sub}</span>}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
