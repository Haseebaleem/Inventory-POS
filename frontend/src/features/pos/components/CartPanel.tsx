import { Minus, Percent, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useState } from "react";
import { ProductThumb } from "@/components/common/ProductThumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";
import { cartTotals, useCartStore, type Discount } from "../store/cart.store";

/** The basket: lines with steppers, the discount, totals and the pay button. */
export function CartPanel({ money, taxRate, onCheckout }: { money: (v: number) => string; taxRate: number; onCheckout: () => void }) {
  const lines = useCartStore((s) => s.lines);
  const discount = useCartStore((s) => s.discount);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);
  const totals = cartTotals(lines, discount, taxRate);

  return (
    <div className="flex h-full min-h-0 flex-col" data-tour="pos-cart">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <ShoppingBag className="size-4 text-primary" /> Current sale
          {totals.items > 0 && <span className="num rounded-full bg-primary/12 px-2 text-xs text-primary">{totals.items}</span>}
        </h2>
        {lines.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clear} className="text-muted-foreground">
            <Trash2 /> Clear
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scroll-thin">
        {lines.length === 0 ? (
          <div className="grid h-full place-items-center p-8 text-center">
            <div className="space-y-2">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted">
                <ShoppingBag className="size-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">The basket is empty</p>
              <p className="text-xs text-muted-foreground">Tap a product or scan a barcode to start a sale.</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y">
            {lines.map((l) => (
              <li key={l.productId} className="flex items-center gap-3 px-4 py-3">
                <ProductThumb name={l.name} imageUrl={l.imageUrl} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.name}</p>
                  <p className="num text-xs text-muted-foreground">
                    {money(l.price)} · <span className="text-foreground">{money(l.price * l.quantity)}</span>
                  </p>
                </div>
                <div className="flex items-center rounded-lg border bg-background">
                  <button type="button" className="grid size-8 place-items-center rounded-l-lg hover:bg-accent" onClick={() => setQuantity(l.productId, l.quantity - 1)} aria-label={`One less ${l.name}`}>
                    <Minus className="size-3.5" />
                  </button>
                  <input
                    className="num h-8 w-10 border-x bg-transparent text-center text-sm outline-none"
                    inputMode="numeric"
                    value={l.quantity}
                    aria-label={`Quantity of ${l.name}`}
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(/\D/g, ""));
                      if (Number.isFinite(n) && n > 0) setQuantity(l.productId, n);
                    }}
                  />
                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded-r-lg hover:bg-accent disabled:opacity-40"
                    onClick={() => setQuantity(l.productId, l.quantity + 1)}
                    disabled={l.quantity >= l.stock}
                    aria-label={`One more ${l.name}`}
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <button type="button" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger" onClick={() => remove(l.productId)} aria-label={`Remove ${l.name}`}>
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t bg-muted/40 p-4">
        <DiscountControl disabled={lines.length === 0} />
        <dl className="num space-y-1 text-sm">
          <Line label="Subtotal" value={money(totals.subtotal)} />
          {totals.discountAmount > 0 && <Line label="Discount" value={`-${money(totals.discountAmount)}`} className="text-success" />}
          {taxRate > 0 && <Line label={`Tax (${taxRate}%)`} value={money(totals.tax)} />}
          <div className="flex items-baseline justify-between border-t pt-2">
            <dt className="font-semibold">Total</dt>
            <dd className="text-2xl font-semibold tracking-tight">{money(totals.total)}</dd>
          </div>
        </dl>
        <Button size="lg" variant="brand" className="h-12 w-full text-base" disabled={lines.length === 0} onClick={onCheckout} data-tour="pos-checkout">
          Charge {money(totals.total)}
          <kbd className="ml-1 hidden rounded border border-white/30 px-1.5 text-[10px] font-normal lg:inline">F9</kbd>
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex justify-between text-muted-foreground", className)}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Amount or percentage off the whole sale. */
function DiscountControl({ disabled }: { disabled: boolean }) {
  const discount = useCartStore((s) => s.discount);
  const setDiscount = useCartStore((s) => s.setDiscount);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<NonNullable<Discount>["type"]>(discount?.type ?? "PERCENT");
  const [value, setValue] = useState(discount ? String(discount.value) : "");

  if (!open && !discount) {
    return (
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-40" data-tour="pos-discount">
        <Percent className="size-3.5" /> Add a discount
      </button>
    );
  }
  const apply = (v: string, t = type) => {
    const n = Number(v);
    setDiscount(Number.isFinite(n) && n > 0 ? { type: t, value: t === "PERCENT" ? Math.min(n, 100) : Math.round(n * 100) / 100 } : null);
  };
  return (
    <div className="flex items-center gap-2" data-tour="pos-discount">
      <div className="flex rounded-lg border bg-background p-0.5 text-xs">
        {(["PERCENT", "AMOUNT"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setType(t);
              apply(value, t);
            }}
            className={cn("rounded-md px-2 py-1 font-medium", type === t ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
          >
            {t === "PERCENT" ? "%" : "Amount"}
          </button>
        ))}
      </div>
      <Input
        autoFocus
        inputMode="decimal"
        className="h-8"
        placeholder={type === "PERCENT" ? "e.g. 10" : "e.g. 50"}
        value={value}
        aria-label="Discount"
        onChange={(e) => {
          setValue(e.target.value);
          apply(e.target.value);
        }}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Remove discount"
        onClick={() => {
          setDiscount(null);
          setValue("");
          setOpen(false);
        }}
      >
        <X />
      </Button>
    </div>
  );
}
