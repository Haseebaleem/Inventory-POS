import { beforeEach, describe, expect, it } from "vitest";
import { cartTotals, useCartStore, type CartLine } from "@/features/pos/store/cart.store";
import { quickCash } from "@/features/pos/utils/cash";
import type { PosProduct } from "@/types/api";

const line = (price: number, quantity: number): CartLine => ({ productId: `p${price}`, name: "x", sku: "X", price, stock: 99, imageUrl: null, quantity });
const product = (stock: number): PosProduct => ({ id: "milk", sku: "MILK", barcode: null, name: "Milk", price: "290.00", stock, imageUrl: null, lowStockThreshold: 5, categoryId: "c" });

describe("cartTotals", () => {
  it("adds lines and tax", () => {
    const t = cartTotals([line(290, 2), line(220, 1)], null, 5);
    expect(t).toEqual({ subtotal: 800, discountAmount: 0, tax: 40, total: 840, items: 3 });
  });
  it("takes a percentage off before tax", () => {
    const t = cartTotals([line(1000, 1)], { type: "PERCENT", value: 10 }, 5);
    expect(t.discountAmount).toBe(100);
    expect(t.tax).toBe(45);
    expect(t.total).toBe(945);
  });
  it("never discounts more than the basket", () => {
    expect(cartTotals([line(100, 1)], { type: "AMOUNT", value: 500 }, 0).total).toBe(0);
    expect(cartTotals([line(100, 1)], { type: "PERCENT", value: 250 }, 0).discountAmount).toBe(100);
  });
  it("rounds to cents like the server", () => {
    expect(cartTotals([line(0.1, 3)], null, 0).subtotal).toBe(0.3);
    expect(cartTotals([line(33.33, 1)], null, 17).tax).toBe(5.67);
  });
});

describe("cart store", () => {
  beforeEach(() => useCartStore.getState().clear());
  it("stops at the stock on the shelf", () => {
    const { add } = useCartStore.getState();
    expect(add(product(2))).toBe("added");
    expect(add(product(2))).toBe("added");
    expect(add(product(2))).toBe("max");
    expect(useCartStore.getState().lines[0].quantity).toBe(2);
  });
  it("refuses a sold-out product", () => {
    expect(useCartStore.getState().add(product(0))).toBe("max");
    expect(useCartStore.getState().lines).toHaveLength(0);
  });
  it("clamps typed quantities and drops a line at zero", () => {
    const s = useCartStore.getState();
    s.add(product(5));
    s.setQuantity("milk", 40);
    expect(useCartStore.getState().lines[0].quantity).toBe(5);
    s.setQuantity("milk", 0);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });
});

describe("quickCash", () => {
  it("offers the exact amount then round notes above it", () => {
    expect(quickCash(840)).toEqual([840, 850, 900, 1000]);
  });
  it("does not repeat a round total", () => {
    expect(quickCash(500)).toEqual([500, 1000, 5000]);
  });
});
