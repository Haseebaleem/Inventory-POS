import { Banknote, CreditCard } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/services/api-client";
import type { PaymentMethod, Sale } from "@/types/api";
import { cn } from "@/utils/cn";
import { quickCash } from "../utils/cash";
import { useCreateSale } from "../hooks/usePos";
import { cartTotals, useCartStore } from "../store/cart.store";

export function CheckoutDialog({ open, onOpenChange, money, taxRate, onDone }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  money: (v: number) => string;
  taxRate: number;
  onDone: (sale: Sale) => void;
}) {
  const lines = useCartStore((s) => s.lines);
  const discount = useCartStore((s) => s.discount);
  const clear = useCartStore((s) => s.clear);
  const totals = cartTotals(lines, discount, taxRate);
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [tendered, setTendered] = useState("");
  const create = useCreateSale();
  const cashRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTendered("");
      create.reset();
      setTimeout(() => cashRef.current?.focus(), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const given = tendered === "" ? totals.total : Number(tendered);
  const change = Math.round((given - totals.total) * 100) / 100;
  const short = method === "CASH" && (!Number.isFinite(given) || given < totals.total);
  const options = useMemo(() => quickCash(totals.total), [totals.total]);

  const submit = () => {
    if (short || create.isPending) return;
    create.mutate(
      {
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        paymentMethod: method,
        // An amount larger than the basket is capped here, as the totals on screen show it.
        ...(discount && totals.discountAmount > 0 ? { discount: discount.type === "AMOUNT" ? { type: "AMOUNT" as const, value: totals.discountAmount } : discount } : {}),
        ...(method === "CASH" ? { amountTendered: given } : {}),
      },
      {
        onSuccess: ({ sale }) => {
          clear();
          onDone(sale);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !create.isPending && onOpenChange(o)}>
      <DialogContent
        size="sm"
        title="Take payment"
        description={`${totals.items} item${totals.items === 1 ? "" : "s"}`}
        locked={create.isPending}
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
              Back
            </Button>
            <Button variant="brand" onClick={submit} loading={create.isPending} disabled={short} data-testid="complete-sale">
              Complete sale
            </Button>
          </>
        }
      >
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="rounded-xl bg-muted/60 p-4 text-center">
            <p className="text-xs text-muted-foreground">Amount due</p>
            <p className="num text-3xl font-semibold tracking-tight">{money(totals.total)}</p>
          </div>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
            {(
              [
                ["CASH", "Cash", Banknote],
                ["CARD", "Card", CreditCard],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={method === value}
                onClick={() => setMethod(value)}
                className={cn("flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition-colors", method === value ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20" : "hover:bg-accent")}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          {method === "CASH" ? (
            <div className="space-y-2">
              <label htmlFor="tendered" className="text-[13px] font-medium">
                Cash received
              </label>
              <Input ref={cashRef} id="tendered" inputMode="decimal" placeholder={String(totals.total)} value={tendered} onChange={(e) => setTendered(e.target.value.replace(/[^\d.]/g, ""))} className="num h-11 text-lg" />
              <div className="flex flex-wrap gap-1.5">
                {options.map((v) => (
                  <button key={v} type="button" onClick={() => setTendered(String(v))} className="num rounded-lg border bg-card px-2.5 py-1 text-xs hover:border-primary/50 hover:bg-accent">
                    {money(v)}
                  </button>
                ))}
              </div>
              <div className={cn("flex items-center justify-between rounded-lg px-3 py-2 text-sm", short ? "bg-danger/10 text-danger" : "bg-success/10 text-success")}>
                <span>{short ? "Not enough cash" : "Change to give"}</span>
                <span className="num font-semibold">{short ? money(totals.total - (Number.isFinite(given) ? given : 0)) : money(change)}</span>
              </div>
            </div>
          ) : (
            <p className="rounded-lg bg-info/10 px-3 py-2 text-sm text-info">Run the card on your terminal, then complete the sale here.</p>
          )}
          {create.error && (
            <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {errorMessage(create.error)}
            </p>
          )}
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}
