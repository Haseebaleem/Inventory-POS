import { Check, FolderTree, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { Category } from "@/types/api";
import { useCategories, useCategoryMutations } from "../hooks/useProducts";

export default function CategoriesPage() {
  useDocumentTitle("Categories");
  const { data, isLoading, error, refetch } = useCategories();
  const { create, rename, remove } = useCategoryMutations();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const add = () => {
    const n = name.trim();
    if (n) create.mutate(n, { onSuccess: () => setName("") });
  };
  const saveRename = () => {
    if (editing && editing.name.trim()) rename.mutate({ id: editing.id, name: editing.name.trim() }, { onSuccess: () => setEditing(null) });
  };

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Categories" description="The aisles of your shop: tabs at the till and groups in the reports." />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="lg:self-start" data-tour="category-form">
          <CardHeader>
            <CardTitle>Add a category</CardTitle>
            <CardDescription>For example Dairy, Snacks or Household.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
            >
              <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Category name" aria-label="Category name" />
              <Button type="submit" loading={create.isPending} disabled={!name.trim()}>
                <Plus /> Add
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="overflow-hidden" data-tour="list">
          <ErrorAlert error={error} onRetry={() => void refetch()} />
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : !data?.length ? (
            <div className="p-4">
              <EmptyState icon={FolderTree} title="No categories yet" description="Add the first one on the left." />
            </div>
          ) : (
            <ul className="divide-y">
              {data.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  {editing?.id === c.id ? (
                    <form
                      className="flex flex-1 items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveRename();
                      }}
                    >
                      <Input autoFocus className="h-9" maxLength={60} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="New name" onKeyDown={(e) => e.key === "Escape" && setEditing(null)} />
                      <Button type="submit" size="icon-sm" aria-label="Save name" loading={rename.isPending}>
                        <Check />
                      </Button>
                      <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel" onClick={() => setEditing(null)}>
                        <X />
                      </Button>
                    </form>
                  ) : (
                    <>
                      <div className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                        <FolderTree className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{c.name}</p>
                        <Link to={`/app/products?category=${c.id}`} className="text-xs text-muted-foreground hover:text-primary hover:underline">
                          {c._count.products} product{c._count.products === 1 ? "" : "s"}
                        </Link>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={`Rename ${c.name}`} onClick={() => setEditing({ id: c.id, name: c.name })}>
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${c.name}`}
                        className="hover:text-danger"
                        disabled={c._count.products > 0}
                        title={c._count.products > 0 ? "Move or delete its products first" : undefined}
                        onClick={() => setToDelete(c)}
                      >
                        <Trash2 />
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete ${toDelete?.name ?? ""}?`}
        description="The category has no products, so nothing else changes."
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </>
  );
}
