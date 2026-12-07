import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { delta } from "@/utils/format";
import { cn } from "@/utils/cn";

/** "+12% vs yesterday" in green, or red when it went down. Nothing to compare with: "new". */
export function Delta({ now, before, suffix, invert }: { now: number; before: number; suffix?: string; invert?: boolean }) {
  const d = delta(now, before);
  if (d === null) return <span>{now > 0 ? "Nothing to compare with yet" : "No sales yet"}</span>;
  const up = d >= 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      <span className={cn("num inline-flex shrink-0 items-center font-medium", good ? "text-success" : "text-danger")}>
        <Icon className="size-3.5" />
        {Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)}%
      </span>
      {suffix}
    </span>
  );
}
