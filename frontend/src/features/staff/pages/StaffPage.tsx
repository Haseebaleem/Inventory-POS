import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, KeyRound, MoreHorizontal, RotateCcw, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Field } from "@/components/forms/Field";
import { initials } from "@/utils/initials";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { useMoney } from "@/features/pos/hooks/usePos";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { errorMessage } from "@/services/api-client";
import type { StaffMember } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatNumber, timeAgo } from "@/utils/format";
import { passwordRule } from "@/utils/password";
import { useStaff, useStaffMutations } from "../hooks/useStaff";

const createSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: passwordRule,
});

type Pending = { kind: "remove" | "suspend"; member: StaffMember } | null;

export default function StaffPage() {
  useDocumentTitle("Staff");
  const { data, isLoading, error, refetch } = useStaff();
  const m = useStaffMutations();
  const { money } = useMoney();
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState<StaffMember | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  return (
    <>
      <div data-tour="page-header">
        <PageHeader
          title="Staff"
          description="Cashiers use the till and see only their own sales."
          actions={
            <span data-tour="page-actions">
              <Button variant="brand" onClick={() => setAdding(true)}>
                <UserPlus /> Add cashier
              </Button>
            </span>
          }
        />
      </div>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      <Card className="overflow-hidden" data-tour="list">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.length ? (
          <div className="p-4">
            <EmptyState icon={Users} title="No staff yet" description="Add a cashier so they can sign in to the till." />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Person</TH>
                <TH className="hidden md:table-cell">Last sign-in</TH>
                <TH className="hidden text-right sm:table-cell">Sales · 30 d</TH>
                <TH>Status</TH>
                <TH className="w-10">
                  <span className="sr-only">Actions</span>
                </TH>
              </TR>
            </THead>
            <TBody>
              {data.map((s) => (
                <TR key={s.id} className={cn(s.suspended && "opacity-60")}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold", s.role === "OWNER" ? "bg-brand-gradient text-white" : "bg-primary/12 text-primary")}>
                        {initials(s.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate font-medium">
                          {s.name}
                          {s.role === "OWNER" && <Badge tone="brand">Owner</Badge>}
                          {s.demo && <Badge tone="info">Demo</Badge>}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD className="hidden text-muted-foreground md:table-cell">{s.lastLoginAt ? timeAgo(s.lastLoginAt) : "Never"}</TD>
                  <TD className="num hidden text-right sm:table-cell">
                    {formatNumber(s.sales30d)}
                    <div className="text-xs text-muted-foreground">{money(s.revenue30d)}</div>
                  </TD>
                  <TD>{s.suspended ? <Badge tone="danger">Suspended</Badge> : <Badge tone="success">Active</Badge>}</TD>
                  <TD>
                    {s.role === "CASHIER" && (
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${s.name}`} />}>
                          <MoreHorizontal />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => setResetFor(s)}>
                            <KeyRound /> Set a new password
                          </DropdownMenuItem>
                          {s.suspended ? (
                            <DropdownMenuItem onClick={() => m.unsuspend.mutate(s.id)}>
                              <RotateCcw /> Restore access
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => setPending({ kind: "suspend", member: s })}>
                              <Ban /> Suspend
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem danger onClick={() => setPending({ kind: "remove", member: s })}>
                            <Trash2 /> Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <AddCashierDialog open={adding} onOpenChange={setAdding} />
      <ResetPasswordDialog member={resetFor} onClose={() => setResetFor(null)} />
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending?.kind === "remove" ? `Remove ${pending.member.name}?` : `Suspend ${pending?.member.name ?? ""}?`}
        description={
          pending?.kind === "remove"
            ? "Someone who never sold anything is deleted. Someone with sales is suspended instead, so their sales keep a name."
            : "They are signed out at once and cannot sign in until you restore them."
        }
        confirmLabel={pending?.kind === "remove" ? "Remove" : "Suspend"}
        danger
        loading={m.remove.isPending || m.suspend.isPending}
        onConfirm={() => {
          if (!pending) return;
          const done = { onSettled: () => setPending(null) };
          if (pending.kind === "remove") m.remove.mutate(pending.member.id, done);
          else m.suspend.mutate(pending.member.id, done);
        }}
      />
    </>
  );
}

function AddCashierDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { create } = useStaffMutations();
  const form = useForm({ resolver: zodResolver(createSchema), defaultValues: { name: "", email: "", password: "" } });
  const errors = form.formState.errors;
  const close = (o: boolean) => {
    if (create.isPending) return;
    onOpenChange(o);
    if (!o) {
      form.reset();
      create.reset();
    }
  };
  const submit = form.handleSubmit((v) =>
    create.mutate(v, {
      onSuccess: () => close(false),
      onError: (e) => {
        const msg = errorMessage(e);
        if (/email/i.test(msg)) form.setError("email", { message: msg });
      },
    }),
  );
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title="Add a cashier"
        description="Tell them their email and password; they can change the password after signing in."
        locked={create.isPending}
        footer={
          <>
            <Button variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button onClick={submit} loading={create.isPending}>
              Add cashier
            </Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={submit} noValidate>
          <Field label="Name" error={errors.name?.message}>
            <Input autoFocus {...form.register("name")} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="off" {...form.register("email")} />
          </Field>
          <Field label="Password" error={errors.password?.message} hint="10+ characters with upper case, lower case and a digit.">
            <PasswordInput autoComplete="new-password" {...form.register("password")} />
          </Field>
          {create.error && !errors.email && <ErrorAlert error={create.error} />}
          <button type="submit" hidden />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ member, onClose }: { member: StaffMember | null; onClose: () => void }) {
  const { resetPassword } = useStaffMutations();
  const [pw, setPw] = useState("");
  const check = passwordRule.safeParse(pw);
  const close = () => {
    if (resetPassword.isPending) return;
    setPw("");
    resetPassword.reset();
    onClose();
  };
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && close()}>
      <DialogContent
        size="sm"
        title={`New password for ${member?.name ?? ""}`}
        description="Their current sessions stop working."
        locked={resetPassword.isPending}
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button disabled={!check.success} loading={resetPassword.isPending} onClick={() => member && resetPassword.mutate({ id: member.id, password: pw }, { onSuccess: close })}>
              Set password
            </Button>
          </>
        }
      >
        <Field label="New password" error={pw && !check.success ? check.error.issues[0]?.message : resetPassword.error ? errorMessage(resetPassword.error) : undefined}>
          <PasswordInput autoFocus autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
      </DialogContent>
    </Dialog>
  );
}
