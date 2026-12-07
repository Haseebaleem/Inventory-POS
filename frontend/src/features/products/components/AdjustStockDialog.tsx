import { ClipboardCheck, PackageMinus, PackagePlus, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/services/api-client";
import type { Product } from "@/types/api";
import { cn } from "@/utils/cn";
import { useAdjustStock } from "../hooks/useProducts";

type Kind = "PURCHASE" | "RETURN" | "DAMAGE" | "ADJUSTMENT";
const KINDS: { id: Kind; label: string; hint: string; icon: typeof PackagePlus; reason: string }[] = [
  { id: "PURCHASE", label: "Delivery", hint: "Stock arrived from a supplier", icon: PackagePlus, reason: "Delivery from supplier" },
  { id: "RETURN", label: "Return", hint: "A customer brought it back", icon: Undo2, reason: "Customer return" },
  { id: "DAMAGE", label: "Damage", hint: "Broken, expired or lost", icon: PackageMinus, reason: "Damaged / expired" },
  { id: "ADJUSTMENT", label: "Stock count", hint: "Set what is really on the shelf", icon: ClipboardCheck, reason: "Stock count" },
];

/** Receive a delivery, record a return or damage, or correct the count after counting the shelf. */
export function AdjustStockDialog({ product, open, onOpenChange }: { product: Pick<Product, "id" | "name" | "stock">; open: boolean; onOpenChange: (o: boolean) => void }) {
  const adjust = useAdjustStock(product.id);
  const [kind, setKind] = useState<Kind>("PURCHASE");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState(KINDS[0].reason);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      setKind("PURCHASE");
      setQty("");
      setReason(KINDS[0].reason);
      setNotes("");
      adjust.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const n = Number(qty);
  const valid = qty !== "" && Number.isInteger(n) && n >= 0 && reason.trim().length > 0;
  // A stock count gives the new total; the others give how many moved.
  const change = kind === "ADJUSTMENT" ? n - product.stock : kind === "DAMAGE" ? -n : n;
  const after = product.stock + change;
  const ok = valid && change !== 0 && after >= 0;

  const submit = () => {
    if (!ok || adjust.isPending) return;
    adjust.mutate({ type: kind, quantity: change, reason: reason.trim(), ...(notes.trim() ? { notes: notes.trim() } : {}) }, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !adjust.isPending && onOpenChange(o)}>
      <DialogContent
        title="Adjust stock"
        description={`${product.name} · ${product.stock} on hand now`}
        locked={adjust.isPending}
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={adjust.isPending}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!ok} loading={adjust.isPending}>
              Save
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="What happened">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={kind === k.id}
                onClick={() => {
                  setKind(k.id);
                  setReason(k.reason);
                }}
                className={cn("flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors", kind === k.id ? "border-primary bg-primary/8 ring-2 ring-primary/20" : "hover:bg-accent")}
              >
                <k.icon className={cn("mt-0.5 size-4 shrink-0", kind === k.id ? "text-primary" : "text-muted-foreground")} />
                <span>
                  <span className="block text-sm font-medium">{k.label}</span>
                  <span className="block text-xs text-muted-foreground">{k.hint}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={kind === "ADJUSTMENT" ? "Counted on the shelf" : "How many"}>
              <Input autoFocus inputMode="numeric" className="num" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} placeholder="0" />
            </Field>
            <div className="rounded-xl bg-muted/60 p-3 text-sm">
              <p className="text-xs text-muted-foreground">Stock after</p>
              <p className={cn("num text-lg font-semibold", after < 0 && "text-danger")}>
                {valid ? after : product.stock}
                {valid && change !== 0 && (
                  <span className={cn("ml-2 text-sm", change > 0 ? "text-success" : "text-danger")}>
                    ({change > 0 ? "+" : ""}
                    {change})
                  </span>
                )}
              </p>
            </div>
          </div>
          {valid && after < 0 && <p className="text-xs text-danger">Only {product.stock} in stock.</p>}
          {valid && change === 0 && <p className="text-xs text-muted-foreground">That is the current stock: nothing to change.</p>}
          <Field label="Reason">
            <Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <Field label="Notes" optional>
            <Textarea rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Invoice number, supplier, batch…" />
          </Field>
          {adjust.error && (
            <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {errorMessage(adjust.error)}
            </p>
          )}
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}
