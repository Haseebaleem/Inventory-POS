import { memo } from "react";
import { ProductThumb } from "@/components/common/ProductThumb";
import type { PosProduct } from "@/types/api";
import { cn } from "@/utils/cn";

/** One product on the till grid. Tapping adds one; sold-out tiles are disabled. */
export const ProductTile = memo(function ProductTile({ product, inCart, money, onAdd }: {
  product: PosProduct;
  inCart: number;
  money: (v: string | number) => string;
  onAdd: (p: PosProduct) => void;
}) {
  const left = product.stock - inCart;
  const out = product.stock <= 0;
  const low = !out && product.stock <= product.lowStockThreshold;
  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      disabled={out}
      aria-label={`Add ${product.name}, ${money(product.price)}, ${out ? "sold out" : `${left} left`}`}
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl border bg-card p-2.5 text-left transition-all",
        "hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-elev focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:translate-y-0",
        out && "cursor-not-allowed opacity-50 hover:translate-y-0 hover:border-border hover:shadow-none",
        inCart > 0 && "border-primary/60 ring-1 ring-primary/30",
      )}
    >
      <ProductThumb name={product.name} imageUrl={product.imageUrl} className="aspect-[4/3] size-auto w-full rounded-lg" />
      {inCart > 0 && (
        <span className="num absolute top-1.5 right-1.5 grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow">
          {inCart}
        </span>
      )}
      <span className="line-clamp-2 min-h-[2.5em] text-[13px] leading-tight font-medium">{product.name}</span>
      <span className="flex items-end justify-between gap-2">
        <span className="num text-sm font-semibold">{money(product.price)}</span>
        <span className={cn("num text-[11px]", out ? "text-danger" : low ? "text-warning" : "text-muted-foreground")}>
          {out ? "Sold out" : `${left} left`}
        </span>
      </span>
    </button>
  );
});
