import {
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Moon,
  Printer,
  ScanLine,
  ShieldCheck,
  Smartphone,
  UserCog,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { SITE } from "@/constants/site";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cn } from "@/utils/cn";

const FEATURES = [
  { icon: ScanLine, title: "A till that keeps up", body: "Tap a tile or scan a barcode; search by name or SKU. Keyboard shortcuts for busy hours: / to search, F9 to charge." },
  { icon: ShieldCheck, title: "Never oversell", body: "Every sale locks the stock it takes. Two tills can sell the last unit at the same moment and only one wins." },
  { icon: Boxes, title: "A stock room with a memory", body: "Deliveries, returns, damage and counts each leave a line. The stock always adds up, and you can see who changed it." },
  { icon: BarChart3, title: "Profit, not only sales", body: "Each sale remembers what the goods cost you, so margins stay right after a price change. Day, cashier, category and hour." },
  { icon: Printer, title: "Receipts for any printer", body: "An 80 mm thermal layout with your logo and footer. Cash change is worked out for you." },
  { icon: Users, title: "Owner and cashiers", body: "Cashiers sell and see their own day. The owner sees everything, manages staff and can suspend an account at once." },
  { icon: Smartphone, title: "Phone, tablet or desk", body: "The till works on a phone with a pull-up basket, on a tablet at the counter or on a desktop with a scanner." },
  { icon: Moon, title: "Light and dark", body: "Easy on the eyes from the morning rush to closing time. Every page has a short guided tour." },
];

const STEPS = [
  { n: "1", title: "Add your products", body: "Name, price, cost, barcode and opening stock. Or start from the demo shop's 37 products." },
  { n: "2", title: "Sell at the till", body: "Your cashiers sign in on any device. Stock drops with every sale and comes back with every refund." },
  { n: "3", title: "Read the numbers", body: "Revenue, profit and best sellers every morning; a warning before anything runs out." },
];

export default function HomePage() {
  useDocumentTitle("");
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div className="bg-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-elev">
              <Zap className="size-3.5 text-primary" /> Point of sale + stock room in one app
            </span>
            <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              Sell faster.
              <br />
              <span className="text-brand-gradient">Know what you earn.</span>
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground">{SITE.description}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className={buttonVariants({ variant: "brand", size: "lg" })}>
                Try the live demo <ArrowRight />
              </Link>
              <a href="#features" className={buttonVariants({ variant: "outline", size: "lg" })}>
                See the features
              </a>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {["No sign-up for the demo", "Owner and cashier roles", "Works on a phone"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-success" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <TillPreview />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Features</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Everything a small shop needs, nothing it does not</h2>
          <p className="mt-3 text-muted-foreground">Built around how a kirana store, bakery or pharmacy actually runs a day.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border bg-card p-5 shadow-elev transition-all hover:-translate-y-0.5 hover:border-primary/40">
              <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-brand-gradient group-hover:text-white">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-y bg-sidebar">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">How it works</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Open in the morning, cash up at night</h2>
          </div>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="relative rounded-2xl border bg-card p-6 shadow-elev">
                <span className="num grid size-9 place-items-center rounded-full bg-brand-gradient text-sm font-semibold text-white">{s.n}</span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <RoleCard
            icon={UserCog}
            title="Sign in as the owner"
            body="Dashboard, reports with profit, products and stock, staff, the website inbox, the audit log and shop settings."
            points={["45 days of sales history", "Low-stock warnings", "CSV exports"]}
          />
          <RoleCard
            icon={ScanLine}
            title="Sign in as a cashier"
            body="The till, receipts and refunds of today, and a running total of your own day for cashing up."
            points={["Barcode and keyboard friendly", "Cash change worked out", "Four demo cashiers to switch between"]}
          />
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-brand-gradient px-6 py-14 text-center text-white shadow-2xl sm:px-12">
          <div className="bg-grid absolute inset-0 opacity-15" aria-hidden />
          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ring up a sale in the next minute</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/85">The demo shop resets every night, so go ahead: sell, refund, change prices, add a cashier.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/login" className={cn(buttonVariants({ size: "lg" }), "bg-white text-primary hover:bg-white/90")}>
                Open the demo <ArrowRight />
              </Link>
              <Link to="/contact" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/40 bg-transparent text-white hover:bg-white/10")}>
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function RoleCard({ icon: Icon, title, body, points }: { icon: typeof UserCog; title: string; body: string; points: string[] }) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-elev">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{body}</p>
      <ul className="mt-4 space-y-1.5 text-sm">
        {points.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success" /> {p}
          </li>
        ))}
      </ul>
      <Link to="/login" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        Try it <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

/** A drawn (not screenshotted) till, so it follows the theme. */
function TillPreview() {
  const tiles = [
    ["Milk 1L", "290", 162],
    ["Bread", "220", 40],
    ["Chips", "175", 15],
    ["Cola 1.5L", "210", 250],
    ["Eggs 12", "420", 75],
    ["Tea 190g", "560", 120],
  ] as const;
  return (
    <div className="relative" aria-hidden>
      <div className="absolute -inset-6 rounded-[2rem] bg-brand-gradient opacity-20 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border bg-card shadow-2xl">
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-danger/60" />
          <span className="size-2.5 rounded-full bg-warning/60" />
          <span className="size-2.5 rounded-full bg-success/60" />
          <span className="ml-3 text-xs text-muted-foreground">Corner Mart · Till</span>
        </div>
        <div className="grid grid-cols-[1fr_150px] sm:grid-cols-[1fr_190px]">
          <div className="space-y-3 p-3">
            <div className="flex h-8 items-center gap-2 rounded-lg border px-2.5 text-xs text-muted-foreground">
              <ScanLine className="size-3.5" /> Scan or search…
            </div>
            <div className="grid grid-cols-3 gap-2">
              {tiles.map(([name, price, hue], i) => (
                <div key={name} className={cn("rounded-lg border p-1.5", i === 0 && "border-primary/60 ring-1 ring-primary/30")}>
                  <div className="aspect-[4/3] rounded-md" style={{ background: `oklch(0.92 0.05 ${hue})` }} />
                  <div className="mt-1 truncate text-[10px] font-medium">{name}</div>
                  <div className="num text-[10px] text-muted-foreground">Rs {price}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col border-l bg-muted/30 p-3 text-[11px]">
            <div className="font-semibold">Current sale</div>
            <div className="mt-2 space-y-1.5">
              {[
                ["Milk 1L ×2", "580"],
                ["Bread ×1", "220"],
                ["Chips ×2", "350"],
              ].map(([n, v]) => (
                <div key={n} className="flex justify-between">
                  <span className="truncate">{n}</span>
                  <span className="num">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-auto space-y-2 border-t pt-2">
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span className="num">Rs 1,150</span>
              </div>
              <div className="rounded-md bg-brand-gradient py-1.5 text-center font-medium text-white">Charge</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
