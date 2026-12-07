import { Badge } from "@/components/ui/badge";

/** Stock level of a product as a coloured badge. */
export function StockBadge({ stock, threshold, active = true }: { stock: number; threshold: number; active?: boolean }) {
  if (!active) return <Badge>Inactive</Badge>;
  if (stock <= 0) return <Badge tone="danger">Out of stock</Badge>;
  if (stock <= threshold) return <Badge tone="warning">Low · {stock}</Badge>;
  return <Badge tone="success">In stock · {stock}</Badge>;
}

export function SaleStatusBadge({ status }: { status: "COMPLETED" | "REFUNDED" }) {
  return status === "COMPLETED" ? <Badge tone="success">Completed</Badge> : <Badge tone="danger">Refunded</Badge>;
}

export function PaymentBadge({ method }: { method: "CASH" | "CARD" }) {
  return <Badge tone={method === "CASH" ? "warning" : "info"}>{method === "CASH" ? "Cash" : "Card"}</Badge>;
}
