import { ArrowLeft, Printer, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { ProductThumb } from "@/components/common/ProductThumb";
import { PaymentBadge, SaleStatusBadge } from "@/components/common/StatusBadge";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useBootstrap, useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { errorMessage } from "@/services/api-client";
import { useAuthStore } from "@/store/auth.store";
import { formatDateTime, formatNumber } from "@/utils/format";
import { Receipt } from "../components/Receipt";
import { useRefund, useSale } from "../hooks/useSales";

const sameUtcDay = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

export default function SaleDetailPage() {
  const { id = "" } = useParams();
  const { data: sale, isLoading, error, refetch } = useSale(id);
  useDocumentTitle(sale ? `Sale ${sale.saleNumber}` : "Sale");
  const business = useBootstrap().data?.business;
  const { money } = useMoney();
  const user = useAuthStore((s) => s.user);
  const refund = useRefund(id);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const canRefund = sale?.status === "COMPLETED" && (user?.role === "OWNER" || (sale.cashier.id === user?.id && sameUtcDay(new Date(sale.createdAt), new Date())));
  const profit = sale?.items?.reduce((sum, i) => sum + (Number(i.productPrice) - Number(i.productCost)) * i.quantity, 0) ?? 0;

  return (
    <>
      <Link to="/app/sales" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All sales
      </Link>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {isLoading || !sale ? (
        !error && (
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <Skeleton className="h-96" />
            <Skeleton className="h-[520px]" />
          </div>
        )
      ) : (
        <>
          <PageHeader
            eyebrow={formatDateTime(sale.createdAt)}
            title={<span className="num">{sale.saleNumber}</span>}
            description={
              <span className="flex flex-wrap items-center gap-2">
                Rung up by {sale.cashier.name} <PaymentBadge method={sale.paymentMethod} /> <SaleStatusBadge status={sale.status} />
              </span>
            }
            actions={
              <>
                <Button variant="outline" onClick={() => window.print()} data-tour="print">
                  <Printer /> Print receipt
                </Button>
                {canRefund && (
                  <Button variant="danger" onClick={() => setOpen(true)} data-tour="refund">
                    <RotateCcw /> Refund
                  </Button>
                )}
              </>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{formatNumber(sale.items?.reduce((n, i) => n + i.quantity, 0) ?? 0)} items</CardTitle>
                </CardHeader>
                <ul className="divide-y border-t">
                  {sale.items?.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                      <ProductThumb name={i.productName} imageUrl={i.product?.imageUrl} />
                      <div className="min-w-0 flex-1">
                        {user?.role === "OWNER" ? (
                          <Link to={`/app/products/${i.productId}`} className="block truncate text-sm font-medium hover:underline">
                            {i.productName}
                          </Link>
                        ) : (
                          <p className="truncate text-sm font-medium">{i.productName}</p>
                        )}
                        <p className="num text-xs text-muted-foreground">
                          {i.quantity} × {money(i.productPrice)}
                        </p>
                      </div>
                      <span className="num text-sm font-medium">{money(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card>
                <CardContent className="num grid grid-cols-2 gap-4 pt-5 text-sm sm:grid-cols-4">
                  <Stat label="Subtotal" value={money(sale.subtotal)} />
                  <Stat label="Discount" value={Number(sale.discountAmount) > 0 ? `-${money(sale.discountAmount)}` : "—"} />
                  <Stat label="Tax" value={money(sale.taxAmount)} />
                  <Stat label="Total" value={money(sale.total)} strong />
                  {sale.paymentMethod === "CASH" && <Stat label="Cash received" value={money(sale.amountTendered ?? sale.total)} />}
                  {sale.paymentMethod === "CASH" && <Stat label="Change given" value={money(sale.changeDue ?? 0)} />}
                  {user?.role === "OWNER" && <Stat label="Profit" value={money(profit - Number(sale.discountAmount))} tone="text-success" />}
                </CardContent>
              </Card>

              {sale.status === "REFUNDED" && (
                <div className="rounded-xl border border-danger/30 bg-danger/8 p-4 text-sm">
                  <p className="font-medium text-danger">Refunded {sale.refundedAt && formatDateTime(sale.refundedAt)}</p>
                  <p className="mt-1 text-muted-foreground">{sale.refundReason}</p>
                </div>
              )}
            </div>

            <div className="print-area lg:sticky lg:top-20 lg:self-start" data-tour="receipt">
              <Receipt sale={sale} business={business} />
            </div>
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={(o) => !refund.isPending && setOpen(o)}>
        <DialogContent
          size="sm"
          title="Refund this sale?"
          description="Every item goes back in stock and the money leaves today's totals. This cannot be undone."
          locked={refund.isPending}
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={refund.isPending}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={refund.isPending}
                disabled={reason.trim().length < 3}
                onClick={() => refund.mutate(reason.trim(), { onSuccess: () => (setOpen(false), setReason("")) })}
              >
                Refund {sale && money(sale.total)}
              </Button>
            </>
          }
        >
          <Field label="Reason" hint="Kept in the audit log." error={refund.error ? errorMessage(refund.error) : undefined}>
            <Textarea rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer returned the item unopened" autoFocus />
          </Field>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`${strong ? "text-lg font-semibold" : "font-medium"} ${tone ?? ""}`}>{value}</p>
    </div>
  );
}
