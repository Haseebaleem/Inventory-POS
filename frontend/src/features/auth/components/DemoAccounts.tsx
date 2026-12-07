import { Crown, ShoppingCart } from "lucide-react";
import { useRef } from "react";
import { STORAGE } from "@/constants/storage";
import type { Role } from "@/store/auth.store";
import type { DemoAccount } from "@/types/api";
import { cn } from "@/utils/cn";
import { useDemoAccounts } from "../hooks/useAuth";

const ROLES: { role: Role; label: string; icon: typeof Crown; blurb: string }[] = [
  { role: "OWNER", label: "Owner", icon: Crown, blurb: "Dashboard, reports, stock, staff" },
  { role: "CASHIER", label: "Cashier", icon: ShoppingCart, blurb: "Till and own sales" },
];

/**
 * Demo sign-ins: each role button fills the form; pressing the same role again fills the
 * next account of that role (three cashiers, to try one till per person).
 */
export function DemoAccounts({ onPick, selected }: { onPick: (a: DemoAccount, position: string) => void; selected?: string }) {
  const { data } = useDemoAccounts();
  const cursor = useRef<Record<string, number>>(readCursor());
  if (!data?.enabled || data.accounts.length === 0) return null;

  const pick = (role: Role) => {
    const list = data.accounts.filter((a) => a.role === role);
    if (!list.length) return;
    const current = list.findIndex((a) => a.email === selected);
    const next = current >= 0 ? (current + 1) % list.length : (cursor.current[role] ?? 0) % list.length;
    cursor.current[role] = next;
    try {
      sessionStorage.setItem(STORAGE.demoCycle, JSON.stringify(cursor.current));
    } catch {
      /* ignore */
    }
    onPick(list[next]!, list.length > 1 ? `${next + 1} of ${list.length}` : "");
  };

  return (
    <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3" data-tour="demo-accounts">
      <p className="px-1 pb-2 text-xs font-medium text-primary">Live demo: pick a role to fill in its sign-in</p>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map(({ role, label, icon: Icon, blurb }) => {
          const list = data.accounts.filter((a) => a.role === role);
          const active = list.some((a) => a.email === selected);
          return (
            <button
              key={role}
              type="button"
              onClick={() => pick(role)}
              data-demo-role={role}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border bg-card p-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent",
                active && "border-primary ring-2 ring-primary/20",
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/12 text-primary">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  {label}
                  {list.length > 1 && <span className="ml-1 text-xs font-normal text-muted-foreground">×{list.length}</span>}
                </span>
                <span className="block text-[11px] leading-snug text-muted-foreground">{blurb}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function readCursor(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE.demoCycle) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}
