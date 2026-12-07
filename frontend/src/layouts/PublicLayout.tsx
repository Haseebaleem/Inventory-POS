import { Dialog as Base } from "@base-ui/react/dialog";
import { Github, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { buttonVariants } from "@/components/ui/button";
import { SITE } from "@/constants/site";
import { homeFor, useAuthStore } from "@/store/auth.store";
import { cn } from "@/utils/cn";

const LINKS = [
  { to: "/#features", label: "Features" },
  { to: "/#how-it-works", label: "How it works" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function PublicLayout() {
  const user = useAuthStore((s) => s.user);
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);

  // Page changes start at the top; "/#features" scrolls to the section.
  useEffect(() => {
    setOpen(false);
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  const cta = user ? (
    <Link to={homeFor(user.role)} className={buttonVariants({ size: "sm" })}>
      Open the app
    </Link>
  ) : (
    <Link to="/login" className={buttonVariants({ size: "sm", variant: "brand" })}>
      Try the live demo
    </Link>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="glass sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="Inventory-POS home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Site">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {!user && (
              <Link to="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
                Sign in
              </Link>
            )}
            <span className="hidden sm:block">{cta}</span>
            <button type="button" className="grid size-9 place-items-center rounded-lg hover:bg-accent md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <Base.Root open={open} onOpenChange={setOpen}>
        <Base.Portal>
          <Base.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Base.Popup className="fixed inset-x-0 top-0 z-50 border-b bg-popover p-4 shadow-2xl transition-transform duration-200 data-[ending-style]:-translate-y-full data-[starting-style]:-translate-y-full">
            <div className="flex items-center justify-between">
              <Base.Title className="sr-only">Menu</Base.Title>
              <Logo />
              <Base.Close aria-label="Close menu" className="grid size-9 place-items-center rounded-lg hover:bg-accent">
                <X className="size-5" />
              </Base.Close>
            </div>
            <nav className="mt-4 grid gap-1" aria-label="Site">
              {LINKS.map((l) => (
                <Link key={l.to} to={l.to} className="rounded-lg px-3 py-3 text-base hover:bg-accent">
                  {l.label}
                </Link>
              ))}
              {!user && (
                <Link to="/login" className="rounded-lg px-3 py-3 text-base hover:bg-accent">
                  Sign in
                </Link>
              )}
            </nav>
            <div className="mt-4 [&>a]:w-full">{cta}</div>
          </Base.Popup>
        </Base.Portal>
      </Base.Root>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t bg-sidebar">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-muted-foreground">{SITE.tagline}. Made for small shops that want to sell faster and stop guessing their stock.</p>
          </div>
          <FooterCol title="Product" links={[["/#features", "Features"], ["/#how-it-works", "How it works"], ["/login", "Live demo"]]} />
          <FooterCol title="Company" links={[["/about", "About"], ["/contact", "Contact"]]} />
          <FooterCol title="Legal" links={[["/privacy", "Privacy policy"], ["/terms", "Terms of use"]]} />
        </div>
        <div className="border-t">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
            <span>© {new Date().getFullYear()} Inventory-POS. A portfolio project: demo data only.</span>
            <a href={SITE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-foreground">
              <Github className="size-3.5" /> Source on GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="text-foreground/80 hover:text-primary">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
