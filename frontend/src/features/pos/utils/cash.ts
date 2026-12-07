/** Notes a customer is likely to hand over for this total (exact, then round-ups). */
export function quickCash(total: number) {
  const steps = [10, 50, 100, 500, 1000, 5000];
  const out = new Set<number>([Math.round(total * 100) / 100]);
  for (const s of steps) {
    const up = Math.ceil(total / s) * s;
    if (up > total) out.add(up);
    if (out.size >= 4) break;
  }
  return [...out].slice(0, 4);
}
