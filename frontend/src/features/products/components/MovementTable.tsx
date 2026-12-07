import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import type { StockMovement } from "@/types/api";
import { MOVEMENT } from "../constants";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format";

/** Stock ledger rows. With `showProduct`, each row names and links its product. */
export function MovementTable({ items, showProduct }: { items: StockMovement[]; showProduct?: boolean }) {
  return (
    <Table>
      <THead>
        <TR>
          <TH>When</TH>
          {showProduct && <TH>Product</TH>}
          <TH>Type</TH>
          <TH className="text-right">Change</TH>
          <TH className="hidden md:table-cell">Reason</TH>
          <TH className="hidden lg:table-cell">By</TH>
        </TR>
      </THead>
      <TBody>
        {items.map((m) => (
          <TR key={m.id}>
            <TD className="whitespace-nowrap text-muted-foreground">{formatDateTime(m.createdAt)}</TD>
            {showProduct && (
              <TD>
                {m.product ? (
                  <Link to={`/app/products/${m.product.id}`} className="font-medium hover:underline">
                    {m.product.name}
                  </Link>
                ) : (
                  "—"
                )}
                <div className="num text-xs text-muted-foreground">{m.product?.sku}</div>
              </TD>
            )}
            <TD>
              <Badge tone={MOVEMENT[m.type].tone}>{MOVEMENT[m.type].label}</Badge>
            </TD>
            <TD className={cn("num text-right font-semibold", m.quantity > 0 ? "text-success" : "text-danger")}>
              {m.quantity > 0 ? "+" : ""}
              {m.quantity}
            </TD>
            <TD className="hidden max-w-xs md:table-cell">
              <div className="truncate">{m.reason}</div>
              {m.notes && <div className="truncate text-xs text-muted-foreground">{m.notes}</div>}
            </TD>
            <TD className="hidden text-muted-foreground lg:table-cell">{m.actor.name}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
