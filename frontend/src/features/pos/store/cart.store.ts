import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { STORAGE } from "@/constants/storage";
import type { PosProduct } from "@/types/api";

export interface CartLine {
  productId: string;
  name: string;
  sku: string;
  price: number;
  /** Stock when the product was last seen: the till never offers more. */
  stock: number;
  imageUrl: string | null;
  quantity: number;
}

export type Discount = { type: "AMOUNT" | "PERCENT"; value: number } | null;

interface CartState {
  lines: CartLine[];
  discount: Discount;
  add: (p: PosProduct) => "added" | "max";
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  setDiscount: (d: Discount) => void;
  clear: () => void;
}

/** Kept per browser tab (sessionStorage): a refresh does not lose the customer's basket. */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      discount: null,
      add: (p) => {
        const existing = get().lines.find((l) => l.productId === p.id);
        if (existing && existing.quantity >= p.stock) return "max";
        if (!existing && p.stock <= 0) return "max";
        set({
          lines: existing
            ? get().lines.map((l) => (l.productId === p.id ? { ...l, quantity: l.quantity + 1, stock: p.stock } : l))
            : [...get().lines, { productId: p.id, name: p.name, sku: p.sku, price: Number(p.price), stock: p.stock, imageUrl: p.imageUrl, quantity: 1 }],
        });
        return "added";
      },
      setQuantity: (productId, quantity) =>
        set({
          lines: get()
            .lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(0, Math.min(quantity, l.stock)) } : l))
            .filter((l) => l.quantity > 0),
        }),
      remove: (productId) => set({ lines: get().lines.filter((l) => l.productId !== productId) }),
      setDiscount: (discount) => set({ discount }),
      clear: () => set({ lines: [], discount: null }),
    }),
    { name: STORAGE.cart, storage: createJSONStorage(() => sessionStorage) },
  ),
);

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Same rules as the server: the discount comes off the subtotal, tax is charged on the rest. */
export function cartTotals(lines: CartLine[], discount: Discount, taxRatePct: number) {
  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.quantity, 0));
  let discountAmount = 0;
  if (discount && discount.value > 0) discountAmount = discount.type === "PERCENT" ? round2((subtotal * Math.min(discount.value, 100)) / 100) : discount.value;
  discountAmount = Math.min(discountAmount, subtotal);
  const taxable = subtotal - discountAmount;
  const tax = round2((taxable * taxRatePct) / 100);
  return { subtotal, discountAmount, tax, total: round2(taxable + tax), items: lines.reduce((s, l) => s + l.quantity, 0) };
}
