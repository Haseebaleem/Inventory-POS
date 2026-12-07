/** Money and dates, formatted the same way everywhere. Amounts arrive as strings or numbers. */
const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(value: string | number | null | undefined, currency = "PKR", opts: { compact?: boolean } = {}) {
  const n = Number(value ?? 0);
  const key = `${currency}:${opts.compact ? 1 : 0}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
      minimumFractionDigits: opts.compact ? 0 : 2,
      maximumFractionDigits: opts.compact ? 1 : 2,
      notation: opts.compact ? "compact" : "standard",
    });
    formatters.set(key, f);
  }
  // "PKR 1,234.00" with a thin space instead of the non-breaking one Intl uses.
  return f.format(Number.isFinite(n) ? n : 0).replace(/\u00a0/g, "\u2009");
}

export const formatNumber = (n: number | string, digits = 0) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatPercent = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export const formatDate = (d: string | Date) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export const formatDateTime = (d: string | Date) =>
  new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const formatTime = (d: string | Date) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "just now", "5 min ago", "3 h ago", else the date. */
export function timeAgo(d: string | Date) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return formatDate(d);
}

/** Change against a previous value, as a percentage (null when there is nothing to compare with). */
export const delta = (now: number, before: number) => (before === 0 ? null : ((now - before) / Math.abs(before)) * 100);

/** YYYY-MM-DD of a local date (date inputs and report ranges). */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
