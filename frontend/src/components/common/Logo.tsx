import { cn } from "@/utils/cn";

/** Till mark: a receipt with a check, on the brand gradient. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white shadow-sm", className)} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[55%]">
        <path d="M6 2h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z" />
        <path d="m9 10 2 2 4-4" />
        <path d="M9 16h6" />
      </svg>
    </span>
  );
}

export function Logo({ className, subtitle }: { className?: string; subtitle?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-semibold tracking-tight">Inventory-POS</span>
        {subtitle && <span className="truncate text-[11px] text-muted-foreground">{subtitle}</span>}
      </span>
    </span>
  );
}
