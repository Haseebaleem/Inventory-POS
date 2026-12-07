import { Dialog as Base } from "@base-ui/react/dialog";
import { ChevronUp, Printer, ScanLine, Search, ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Receipt } from "@/features/sales/components/Receipt";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { PosProduct, Sale } from "@/types/api";
import { cn } from "@/utils/cn";
import { CartPanel } from "../components/CartPanel";
import { CheckoutDialog } from "../components/CheckoutDialog";
import { ProductTile } from "../components/ProductTile";
import { useBootstrap, useMoney, useMyDay, usePosSearch } from "../hooks/usePos";
import { cartTotals, useCartStore } from "../store/cart.store";

export default function PosPage() {
  const boot = useBootstrap();
  const { money } = useMoney();
  const taxRate = Number(boot.data?.business.taxRate ?? 0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const q = useDebouncedValue(query.trim(), 200);
  const search = usePosSearch(q, category);
  const lines = useCartStore((s) => s.lines);
  const add = useCartStore((s) => s.add);
  const discount = useCartStore((s) => s.discount);
  const [checkout, setCheckout] = useState(false);
  const [basket, setBasket] = useState(false);
  const [done, setDone] = useState<Sale | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "Till · Inventory-POS";
  }, []);

  const inCart = useMemo(() => new Map(lines.map((l) => [l.productId, l.quantity])), [lines]);
  const totals = cartTotals(lines, discount, taxRate);

  const addProduct = useCallback(
    (p: PosProduct) => {
      if (add(p) === "max") toast.warning(p.stock <= 0 ? `${p.name} is sold out` : `Only ${p.stock} of ${p.name} in stock`);
    },
    [add],
  );

  // Scanners type the code and press Enter: an exact barcode or SKU goes straight into the basket.
  const onSearchEnter = () => {
    const code = query.trim();
    if (!code) return;
    const items = search.data?.products ?? [];
    const exact = items.find((p) => p.barcode === code || p.sku === code.toUpperCase()) ?? (items.length === 1 && q === code ? items[0] : undefined);
    if (exact) {
      addProduct(exact);
      setQuery("");
    }
  };

  // "/" focuses the search, F9 takes payment, Esc clears the search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "F9" && lines.length && !checkout) {
        e.preventDefault();
        setCheckout(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lines.length, checkout]);

  const startCheckout = () => {
    setBasket(false);
    setCheckout(true);
  };

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex min-h-0 min-w-0 flex-col" aria-label="Products">
        <div className="space-y-3 border-b bg-card/50 p-3 sm:p-4">
          <div className="flex gap-2">
            <div className="relative flex-1" data-tour="pos-search">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSearchEnter();
                  if (e.key === "Escape") setQuery("");
                }}
                placeholder="Search name or SKU, or scan a barcode"
                aria-label="Search products or scan a barcode"
                className="h-11 w-full rounded-xl border border-input bg-card pr-20 pl-9 text-sm shadow-xs outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                autoComplete="off"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1.5 text-muted-foreground">
                {query ? (
                  <button type="button" className="pointer-events-auto rounded p-0.5 hover:bg-accent" onClick={() => setQuery("")} aria-label="Clear search">
                    <X className="size-4" />
                  </button>
                ) : (
                  <>
                    <ScanLine className="size-4" />
                    <kbd className="hidden rounded border px-1.5 text-[10px] sm:inline">/</kbd>
                  </>
                )}
              </span>
            </div>
            <MyDayChip money={money} />
          </div>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="tablist" aria-label="Categories" data-tour="pos-categories">
            <CategoryChip active={!category} onClick={() => setCategory(undefined)} label="All" />
            {boot.data?.categories.map((c) => (
              <CategoryChip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)} label={c.name} count={c.products} />
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-28 scroll-thin sm:p-4 lg:pb-4">
          <ErrorAlert error={search.error} onRetry={() => void search.refetch()} />
          {search.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {Array.from({ length: 10 }, (_, i) => (
                <Skeleton key={i} className="h-48 rounded-xl" />
              ))}
            </div>
          ) : search.data?.products.length === 0 ? (
            <div className="grid place-items-center py-20 text-center">
              <div className="space-y-1">
                <p className="text-sm font-medium">No product matches “{q}”</p>
                <p className="text-xs text-muted-foreground">Check the spelling, or try the SKU or barcode.</p>
              </div>
            </div>
          ) : (
            <div className={cn("grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5", search.isFetching && "opacity-70")} data-tour="pos-grid">
              {search.data?.products.map((p) => <ProductTile key={p.id} product={p} inCart={inCart.get(p.id) ?? 0} money={money} onAdd={addProduct} />)}
            </div>
          )}
        </div>
      </section>

      {/* Desktop: the basket beside the grid. */}
      <aside className="hidden min-h-0 border-l bg-card lg:block" aria-label="Basket">
        <CartPanel money={money} taxRate={taxRate} onCheckout={startCheckout} />
      </aside>

      {/* Phone and tablet: a bar at the bottom that opens the basket. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-3 backdrop-blur lg:hidden" data-tour="pos-cart-bar">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setBasket(true)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border bg-background px-3 py-2 text-left" aria-label="Open the basket">
            <span className="relative">
              <ShoppingBag className="size-5 text-primary" />
              {totals.items > 0 && <span className="num absolute -top-2 -right-2 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{totals.items}</span>}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-muted-foreground">{totals.items ? "Basket" : "Basket is empty"}</span>
              <span className="num block font-semibold">{money(totals.total)}</span>
            </span>
            <ChevronUp className="size-4 text-muted-foreground" />
          </button>
          <Button variant="brand" size="lg" disabled={!lines.length} onClick={startCheckout}>
            Charge
          </Button>
        </div>
      </div>
      <Base.Root open={basket} onOpenChange={setBasket}>
        <Base.Portal>
          <Base.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 lg:hidden" />
          <Base.Popup className="fixed inset-x-0 bottom-0 z-50 h-[85dvh] rounded-t-2xl border-t bg-card shadow-2xl transition-transform duration-200 data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full lg:hidden">
            <Base.Title className="sr-only">Basket</Base.Title>
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" aria-hidden />
            <CartPanel money={money} taxRate={taxRate} onCheckout={startCheckout} />
          </Base.Popup>
        </Base.Portal>
      </Base.Root>

      <CheckoutDialog open={checkout} onOpenChange={setCheckout} money={money} taxRate={taxRate} onDone={(sale) => {
        setCheckout(false);
        setDone(sale);
        toast.success(`Sale ${sale.saleNumber} complete`, { description: sale.changeDue && Number(sale.changeDue) > 0 ? `Give ${money(sale.changeDue)} change` : undefined });
      }} />

      <Dialog open={!!done} onOpenChange={(o) => {
        if (!o) {
          setDone(null);
          setTimeout(() => searchRef.current?.focus(), 50);
        }
      }}>
        {done && (
          <DialogContent
            size="sm"
            title="Sale complete"
            description={done.changeDue && Number(done.changeDue) > 0 ? `Change to give: ${money(done.changeDue)}` : "Paid in full"}
            footer={
              <>
                <Link to={`/app/sales/${done.id}`} className="mr-auto self-center text-sm text-primary hover:underline">
                  Open sale
                </Link>
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer /> Print
                </Button>
                <Button onClick={() => setDone(null)} autoFocus>
                  New sale
                </Button>
              </>
            }
          >
            <div className="print-area rounded-lg bg-muted/50 p-3">
              <Receipt sale={done} business={boot.data?.business} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function CategoryChip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count?: number }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {label}
      {count !== undefined && <span className={cn("num ml-1.5 text-xs", active ? "text-primary-foreground/80" : "text-muted-foreground/70")}>{count}</span>}
    </button>
  );
}

function MyDayChip({ money }: { money: (v: number) => string }) {
  const { data } = useMyDay();
  return (
    <div className="hidden shrink-0 items-center gap-3 rounded-xl border bg-card px-3 sm:flex" data-tour="my-day" title="Your sales today">
      <div className="leading-tight">
        <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">My day</p>
        <p className="num text-sm font-semibold">{money(data?.total ?? 0)}</p>
      </div>
      <div className="num border-l pl-3 text-[11px] leading-tight text-muted-foreground">
        <p>{data?.sales ?? 0} sales</p>
        <p>
          Cash {money(data?.cash ?? 0).replace(/^[A-Z]{3} /, "")}
        </p>
      </div>
    </div>
  );
}
