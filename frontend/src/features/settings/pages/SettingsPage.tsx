import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Store, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { assetUrl } from "@/config/env";
import { Receipt } from "@/features/sales/components/Receipt";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { toast } from "sonner";
import type { Business, Sale } from "@/types/api";
import { useBusiness, useBusinessMutations } from "../hooks/useSettings";

const CURRENCIES = ["PKR", "SAR", "AED", "USD", "EUR", "GBP"] as const;

const schema = z.object({
  name: z.string().trim().min(1, "Enter the shop name").max(120),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(30),
  currency: z.enum(CURRENCIES),
  taxRate: z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 50, "0 to 50, at most 2 decimals"),
  receiptFooter: z.string().trim().max(200),
});
type Values = z.infer<typeof schema>;

/** A made-up sale, to preview the receipt with the settings being edited. */
const SAMPLE: Sale = {
  id: "preview",
  saleNumber: "S-20261207-00042",
  subtotal: "1150.00",
  discountAmount: "50.00",
  taxAmount: "0",
  total: "0",
  paymentMethod: "CASH",
  amountTendered: "2000.00",
  changeDue: "0",
  status: "COMPLETED",
  refundedAt: null,
  refundReason: null,
  createdAt: new Date().toISOString(),
  cashier: { id: "c", name: "Ayesha Khan" },
  items: [
    { id: "1", productId: "a", productName: "Nestlé Milk 1L", productPrice: "290.00", productCost: "250.00", quantity: 2, lineTotal: "580.00" },
    { id: "2", productId: "b", productName: "Dawn Bread Large", productPrice: "220.00", productCost: "180.00", quantity: 1, lineTotal: "220.00" },
    { id: "3", productId: "c", productName: "Lays Masala 70g", productPrice: "175.00", productCost: "140.00", quantity: 2, lineTotal: "350.00" },
  ],
};

export default function SettingsPage() {
  useDocumentTitle("Shop settings");
  const { data: business, isLoading, error, refetch } = useBusiness();
  const { update, uploadLogo, removeLogo } = useBusinessMutations();
  const fileRef = useRef<HTMLInputElement>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", address: "", phone: "", currency: "PKR", taxRate: "0", receiptFooter: "" },
  });
  const { register, control, handleSubmit, reset, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (business)
      reset({
        name: business.name,
        address: business.address ?? "",
        phone: business.phone ?? "",
        currency: (CURRENCIES as readonly string[]).includes(business.currency) ? (business.currency as Values["currency"]) : "PKR",
        taxRate: String(Number(business.taxRate)),
        receiptFooter: business.receiptFooter ?? "",
      });
  }, [business, reset]);

  const live = useWatch({ control });
  const preview: Business | undefined = business && {
    ...business,
    name: live.name || business.name,
    address: live.address || null,
    phone: live.phone || null,
    currency: live.currency ?? business.currency,
    taxRate: live.taxRate && /^\d+(\.\d+)?$/.test(live.taxRate) ? live.taxRate : business.taxRate,
    receiptFooter: live.receiptFooter || null,
  };
  const rate = Number(preview?.taxRate ?? 0);
  const net = Number(SAMPLE.subtotal) - Number(SAMPLE.discountAmount);
  const tax = Math.round(net * rate) / 100;
  const sample: Sale = { ...SAMPLE, taxAmount: tax.toFixed(2), total: (net + tax).toFixed(2), changeDue: (2000 - net - tax).toFixed(2) };

  const onSubmit = handleSubmit((v) =>
    update.mutate(
      { name: v.name, address: v.address || null, phone: v.phone || null, currency: v.currency, taxRate: Number(v.taxRate), receiptFooter: v.receiptFooter || null },
      { onSuccess: ({ business: b }) => reset({ ...v, taxRate: String(Number(b.taxRate)) }) },
    ),
  );

  if (isLoading) return <Skeleton className="h-[600px]" />;

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Shop settings" description="What prints on every receipt, your currency and the tax rate." />
      </div>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <Card data-tour="shop-profile">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="size-4 text-primary" /> Your shop
              </CardTitle>
              <CardDescription>Printed at the top of every receipt.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Shop name" error={errors.name?.message} className="sm:col-span-2">
                <Input {...register("name")} />
              </Field>
              <Field label="Address" optional error={errors.address?.message}>
                <Input {...register("address")} placeholder="Shop 4, Main Market, Lahore" />
              </Field>
              <Field label="Phone" optional error={errors.phone?.message}>
                <Input {...register("phone")} inputMode="tel" placeholder="+92 300 1234567" />
              </Field>
              <Field label="Receipt footer" optional error={errors.receiptFooter?.message} className="sm:col-span-2" hint="A thank-you line, your return policy or opening hours.">
                <Textarea rows={2} maxLength={200} {...register("receiptFooter")} placeholder="Thank you for shopping with us!" />
              </Field>
            </CardContent>
          </Card>

          <Card data-tour="shop-money">
            <CardHeader>
              <CardTitle>Currency and tax</CardTitle>
              <CardDescription>Tax is added to every sale after its discount. The next sale uses the new rate; past sales do not change.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Currency">
                <Controller control={control} name="currency" render={({ field }) => <Select value={field.value} onChange={field.onChange} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />} />
              </Field>
              <Field label="Tax rate (%)" error={errors.taxRate?.message} hint="0 if your prices already include tax.">
                <Input {...register("taxRate")} inputMode="decimal" className="num" />
              </Field>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={!formState.isDirty || update.isPending} onClick={() => reset()}>
              Discard
            </Button>
            <Button type="submit" variant="brand" loading={update.isPending} disabled={!formState.isDirty}>
              Save settings
            </Button>
          </div>
          {update.error && <ErrorAlert error={update.error} />}
        </form>

        <div className="space-y-6">
          <Card data-tour="shop-logo">
            <CardHeader>
              <CardTitle>Logo</CardTitle>
              <CardDescription>Square works best. JPG, PNG or WebP up to 5 MB.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border bg-muted">
                {business?.logoUrl ? <img src={assetUrl(business.logoUrl)!} alt="Shop logo" className="size-full object-cover" /> : <Store className="size-6 text-muted-foreground" />}
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} loading={uploadLogo.isPending}>
                  <ImagePlus /> {business?.logoUrl ? "Change" : "Upload"}
                </Button>
                {business?.logoUrl && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => removeLogo.mutate()} loading={removeLogo.isPending}>
                    <Trash2 /> Remove
                  </Button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.size > 5 * 1024 * 1024) return void toast.error("The logo is larger than 5 MB");
                  uploadLogo.mutate(f);
                }}
              />
            </CardContent>
          </Card>

          <div data-tour="receipt-preview">
            <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">Receipt preview</p>
            <div className="rounded-xl bg-muted/50 p-4">
              <Receipt sale={sample} business={preview} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
