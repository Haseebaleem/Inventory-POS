import { BarChart3, ScanLine, ShieldCheck } from "lucide-react";
import { Link, Navigate, Outlet } from "react-router";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { homeFor, useAuthStore } from "@/store/auth.store";

const POINTS = [
  { icon: ScanLine, title: "Ring up in seconds", body: "Search, scan or tap. Cash change worked out for you." },
  { icon: ShieldCheck, title: "Never oversell", body: "Every sale locks the stock it takes, even with five tills at once." },
  { icon: BarChart3, title: "Know your profit", body: "Revenue, margin and best sellers from the cost of every item sold." },
];

/** Sign-in screen: brand panel on the left (desktop), the form on the right. */
export function AuthLayout() {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-gradient p-10 text-white lg:flex lg:flex-col">
        <div className="bg-grid absolute inset-0 opacity-30 [--grid-line:rgb(255_255_255/0.12)]" aria-hidden />
        <Link to="/" className="relative flex items-center gap-2.5 font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden>
              <path d="M6 2h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z" />
              <path d="m9 10 2 2 4-4" />
            </svg>
          </span>
          Inventory-POS
        </Link>
        <div className="relative mt-auto max-w-md space-y-8">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">The till and the stock room, finally talking to each other.</h2>
          <ul className="space-y-5">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/15">
                  <p.icon className="size-4.5" />
                </span>
                <span>
                  <span className="block font-medium">{p.title}</span>
                  <span className="block text-sm text-white/80">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-10 text-xs text-white/70">Demo data resets every night.</p>
      </aside>
      <main className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link to="/" className="lg:invisible">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
