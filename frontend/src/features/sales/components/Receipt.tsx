import { assetUrl } from "@/config/env";
import type { Business, Sale } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDateTime, formatMoney } from "@/utils/format";

/**
 * The customer's receipt, laid out for an 80 mm thermal roll. Inside `.print-area` it is the
 * only thing that prints (see utilities.css).
 */
export function Receipt({ sale, business, className }: { sale: Sale; business?: Business; className?: string }) {
  const currency = business?.currency ?? "PKR";
  const m = (v: string | number | null | undefined) => formatMoney(v, currency);
  const discount = Number(sale.discountAmount);
  const tax = Number(sale.taxAmount);
  return (
    <div className={cn("receipt-print mx-auto w-full max-w-[320px] bg-white p-5 font-mono text-[12px] leading-relaxed text-neutral-900 shadow-elev ring-1 ring-black/5", className)}>
      <div className="text-center">
        {business?.logoUrl && <img src={assetUrl(business.logoUrl)!} alt="" className="mx-auto mb-2 size-12 rounded-md object-cover" />}
        <div className="text-[14px] font-bold tracking-tight">{business?.name ?? "Receipt"}</div>
        {business?.address && <div className="text-neutral-600">{business.address}</div>}
        {business?.phone && <div className="text-neutral-600">{business.phone}</div>}
      </div>
      <Rule />
      <Row label="Receipt" value={sale.saleNumber} />
      <Row label="Date" value={formatDateTime(sale.createdAt)} />
      <Row label="Cashier" value={sale.cashier.name} />
      {sale.status === "REFUNDED" && <div className="mt-1 rounded bg-neutral-900 py-0.5 text-center text-[11px] font-bold tracking-widest text-white">REFUNDED</div>}
      <Rule />
      <ul className="space-y-1.5">
        {sale.items?.map((i) => (
          <li key={i.id}>
            <div className="truncate">{i.productName}</div>
            <div className="flex justify-between text-neutral-600">
              <span>
                {i.quantity} × {m(i.productPrice)}
              </span>
              <span className="text-neutral-900">{m(i.lineTotal)}</span>
            </div>
          </li>
        ))}
      </ul>
      <Rule />
      <Row label="Subtotal" value={m(sale.subtotal)} />
      {discount > 0 && <Row label="Discount" value={`-${m(discount)}`} />}
      {tax > 0 && <Row label={`Tax${business ? ` (${Number(business.taxRate)}%)` : ""}`} value={m(tax)} />}
      <div className="mt-1 flex justify-between border-t border-dashed border-neutral-400 pt-1.5 text-[14px] font-bold">
        <span>TOTAL</span>
        <span>{m(sale.total)}</span>
      </div>
      <Row label={sale.paymentMethod === "CASH" ? "Cash" : "Card"} value={m(sale.amountTendered ?? sale.total)} />
      {sale.changeDue !== null && Number(sale.changeDue) > 0 && <Row label="Change" value={m(sale.changeDue)} />}
      {sale.refundReason && (
        <>
          <Rule />
          <div className="text-neutral-600">Refund: {sale.refundReason}</div>
        </>
      )}
      <Rule />
      <p className="text-center text-neutral-600">{business?.receiptFooter || "Thank you for your visit!"}</p>
      <Barcode value={sale.saleNumber} />
    </div>
  );
}

const Rule = () => <div className="my-2 border-t border-dashed border-neutral-400" />;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-neutral-600">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/** Decorative bars from the sale number, so the printout looks like a real till slip. */
function Barcode({ value }: { value: string }) {
  const bars = [...value].flatMap((c) => {
    const n = c.charCodeAt(0);
    return [1 + (n % 3), 1 + ((n >> 2) % 2), 1 + ((n >> 3) % 3), 1];
  });
  let x = 0;
  return (
    <svg viewBox={`0 0 ${bars.reduce((a, b) => a + b, 0)} 20`} className="mx-auto mt-3 h-8 w-48" aria-hidden preserveAspectRatio="none">
      {bars.map((w, i) => {
        const rect = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w} height={20} fill="currentColor" /> : null;
        x += w;
        return rect;
      })}
    </svg>
  );
}
