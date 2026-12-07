import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { z } from "zod";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { assetUrl } from "@/config/env";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ApiError, errorMessage } from "@/services/api-client";
import { cn } from "@/utils/cn";
import { formatPercent } from "@/utils/format";
import { useCategories, useProduct, useSaveProduct } from "../hooks/useProducts";

const money = z
  .string()
  .trim()
  .min(1, "Required")
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), "A number with at most 2 decimals");
const whole = (label: string) => z.string().trim().refine((v) => /^\d+$/.test(v), `${label}: a whole number`);

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter a name").max(120),
    sku: z
      .string()
      .trim()
      .min(1, "Enter a SKU")
      .max(40)
      .regex(/^[A-Za-z0-9._-]+$/, "Letters, digits, . _ - only"),
    barcode: z.string().trim().refine((v) => v === "" || /^\d{6,14}$/.test(v), "6 to 14 digits"),
    description: z.string().max(1000),
    categoryId: z.string().min(1, "Choose a category"),
    price: money,
    costPrice: money,
    stock: whole("Stock"),
    lowStockThreshold: whole("Low-stock level"),
    active: z.boolean(),
  })
  .refine((v) => Number(v.price) >= Number(v.costPrice), { path: ["price"], message: "The price is below the cost" });
type Values = z.infer<typeof schema>;

const MAX_IMAGE = 5 * 1024 * 1024;

export default function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? "Edit product" : "Add product");
  const product = useProduct(id ?? "", editing);
  const categories = useCategories();
  const save = useSaveProduct(id);
  const navigate = useNavigate();
  const { currency, money: fmt } = useMoney();
  const fileRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState<string>();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", sku: "", barcode: "", description: "", categoryId: "", price: "", costPrice: "", stock: "0", lowStockThreshold: "10", active: true },
  });
  const { register, control, handleSubmit, reset, setError, formState } = form;
  const errors = formState.errors;

  // Load the product into the form once.
  const p = editing ? product.data : undefined;
  useEffect(() => {
    if (p)
      reset({
        name: p.name,
        sku: p.sku,
        barcode: p.barcode ?? "",
        description: p.description ?? "",
        categoryId: p.categoryId,
        price: String(Number(p.price)),
        costPrice: String(Number(p.costPrice)),
        stock: String(p.stock),
        lowStockThreshold: String(p.lowStockThreshold),
        active: p.active,
      });
  }, [p, reset]);

  const [price, cost] = useWatch({ control, name: ["price", "costPrice"] });
  const margin = Number(price) > 0 ? ((Number(price) - Number(cost || 0)) / Number(price)) * 100 : null;
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const shownImage = preview ?? (!removeImage ? assetUrl(p?.imageUrl) : null);

  const onSubmit = handleSubmit((v) => {
    const fd = new FormData();
    fd.append("name", v.name);
    fd.append("sku", v.sku.toUpperCase());
    fd.append("barcode", v.barcode);
    fd.append("description", v.description);
    fd.append("categoryId", v.categoryId);
    fd.append("price", v.price);
    fd.append("costPrice", v.costPrice);
    fd.append("lowStockThreshold", v.lowStockThreshold);
    if (!editing) fd.append("stock", v.stock);
    else fd.append("active", String(v.active));
    if (image) fd.append("image", image);
    else if (removeImage) fd.append("removeImage", "true");
    save.mutate(fd, {
      onSuccess: ({ product: saved }) => navigate(`/app/products/${saved.id}`),
      onError: (e) => {
        const msg = errorMessage(e);
        if (e instanceof ApiError && e.status === 409) {
          if (/barcode/i.test(msg)) setError("barcode", { message: "Another product has this barcode" });
          else setError("sku", { message: "Another product has this SKU" });
        }
      },
    });
  });

  if (editing && product.isLoading) {
    return <Skeleton className="h-[600px]" />;
  }

  return (
    <>
      <Link to={editing ? `/app/products/${id}` : "/app/products"} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {editing ? "Back to the product" : "All products"}
      </Link>
      <PageHeader title={editing ? `Edit ${p?.name ?? "product"}` : "Add a product"} description={editing ? "Past sales keep the price they were sold at." : "It shows at the till as soon as it is saved."} />
      <ErrorAlert error={product.error} />

      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" noValidate>
        <div className="space-y-6">
          <Card data-tour="product-basics">
            <CardHeader>
              <CardTitle>Basics</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" error={errors.name?.message} className="sm:col-span-2">
                <Input {...register("name")} placeholder="e.g. Nestlé Milk 1L" />
              </Field>
              <Field label="SKU" error={errors.sku?.message} hint="Your own short code.">
                <Input {...register("sku")} className="num uppercase" placeholder="MILK-1L" />
              </Field>
              <Field label="Barcode" optional error={errors.barcode?.message} hint="The number under the bars on the pack.">
                <Input {...register("barcode")} className="num" inputMode="numeric" placeholder="8964000123456" />
              </Field>
              <Field label="Category" error={errors.categoryId?.message} className="sm:col-span-2">
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={categories.data?.length ? "Choose a category" : "Add a category first"}
                      options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
                    />
                  )}
                />
              </Field>
              {!categories.isLoading && !categories.data?.length && (
                <p className="text-xs text-warning sm:col-span-2">
                  You have no categories yet. <Link to="/app/categories" className="underline">Add one</Link> first.
                </p>
              )}
              <Field label="Description" optional className="sm:col-span-2">
                <Textarea rows={3} {...register("description")} placeholder="Size, flavour, supplier…" />
              </Field>
            </CardContent>
          </Card>

          <Card data-tour="product-pricing">
            <CardHeader>
              <CardTitle>Price</CardTitle>
              <CardDescription>In {currency}. The margin updates as you type.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Field label="Selling price" error={errors.price?.message}>
                <Input {...register("price")} inputMode="decimal" className="num" placeholder="0.00" />
              </Field>
              <Field label="Cost price" error={errors.costPrice?.message} hint="What you pay the supplier.">
                <Input {...register("costPrice")} inputMode="decimal" className="num" placeholder="0.00" />
              </Field>
              <div className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground">Profit per unit</p>
                <p className={cn("num text-lg font-semibold", margin !== null && margin < 0 ? "text-danger" : "text-success")}>
                  {margin === null ? "—" : fmt(Number(price) - Number(cost || 0))}
                </p>
                <p className="num text-xs text-muted-foreground">{margin === null ? "Enter a price" : `${formatPercent(margin)} margin`}</p>
              </div>
            </CardContent>
          </Card>

          <Card data-tour="product-stock">
            <CardHeader>
              <CardTitle>Stock</CardTitle>
              <CardDescription>{editing ? "To change the stock, use Adjust stock on the product page, so every change is recorded." : "How many you have on the shelf right now."}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {!editing && (
                <Field label="Opening stock" error={errors.stock?.message}>
                  <Input {...register("stock")} inputMode="numeric" className="num" />
                </Field>
              )}
              <Field label="Low-stock level" error={errors.lowStockThreshold?.message} hint="Warn me at or below this many.">
                <Input {...register("lowStockThreshold")} inputMode="numeric" className="num" />
              </Field>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card data-tour="product-image">
            <CardHeader>
              <CardTitle>Photo</CardTitle>
              <CardDescription>JPG, PNG or WebP, up to 5 MB.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl border-2 border-dashed bg-muted/40 transition-colors hover:border-primary/50"
              >
                {shownImage ? (
                  <img src={shownImage} alt="" className="size-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                    <ImagePlus className="size-6" /> Choose a photo
                  </span>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.size > MAX_IMAGE) return setImageError("The photo is larger than 5 MB");
                  setImageError(undefined);
                  setImage(f);
                  setRemoveImage(false);
                }}
              />
              {imageError && <p className="text-xs text-danger">{imageError}</p>}
              {shownImage && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => {
                    setImage(null);
                    setRemoveImage(Boolean(p?.imageUrl));
                  }}
                >
                  <Trash2 /> Remove photo
                </Button>
              )}
            </CardContent>
          </Card>

          {editing && (
            <Card data-tour="product-active">
              <CardContent className="flex items-start justify-between gap-4 pt-5">
                <div>
                  <p className="text-sm font-medium">For sale</p>
                  <p className="text-xs text-muted-foreground">Off hides it from the till; its history stays.</p>
                </div>
                <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="For sale" />} />
              </CardContent>
            </Card>
          )}

          {save.error && !(save.error instanceof ApiError && save.error.status === 409) && <ErrorAlert error={save.error} />}
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" className="flex-1" loading={save.isPending}>
              {editing ? "Save changes" : "Add product"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
