import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/common/PageHeader";
import { Field } from "@/components/forms/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { errorMessage } from "@/services/api-client";
import { useAuthStore } from "@/store/auth.store";
import { formatDateTime } from "@/utils/format";
import { passwordRule } from "@/utils/password";
import { useChangePassword, useUpdateName } from "../hooks/useAuth";

const nameSchema = z.object({ name: z.string().trim().min(1, "Enter your name").max(80) });
const pwSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: passwordRule, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "The passwords do not match" });

export default function AccountPage() {
  const user = useAuthStore((s) => s.user)!;
  const updateName = useUpdateName();
  const changePw = useChangePassword();
  const nameForm = useForm({ resolver: zodResolver(nameSchema), values: { name: user.name } });
  const pwForm = useForm({ resolver: zodResolver(pwSchema), defaultValues: { currentPassword: "", newPassword: "", confirm: "" } });

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="My account" description="Your name and password. The owner manages everyone else under Staff." />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card data-tour="profile">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" /> Profile
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              {user.email} <Badge tone="brand">{user.role === "OWNER" ? "Owner" : "Cashier"}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={nameForm.handleSubmit((v) => updateName.mutate(v.name))}>
              <Field label="Name" error={nameForm.formState.errors.name?.message} hint="Printed on the receipts you ring up.">
                <Input autoComplete="name" {...nameForm.register("name")} />
              </Field>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">{user.lastLoginAt ? `Last sign-in ${formatDateTime(user.lastLoginAt)}` : ""}</span>
                <Button type="submit" loading={updateName.isPending} disabled={!nameForm.formState.isDirty}>
                  Save
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <Card data-tour="password">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" /> Password
            </CardTitle>
            <CardDescription>At least 10 characters, with upper case, lower case and a digit.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={pwForm.handleSubmit((v) =>
                changePw.mutate(v, {
                  onSuccess: () => pwForm.reset(),
                  onError: (e) => pwForm.setError("currentPassword", { message: errorMessage(e) }),
                }),
              )}
            >
              <Field label="Current password" error={pwForm.formState.errors.currentPassword?.message}>
                <PasswordInput autoComplete="current-password" {...pwForm.register("currentPassword")} />
              </Field>
              <Field label="New password" error={pwForm.formState.errors.newPassword?.message}>
                <PasswordInput autoComplete="new-password" {...pwForm.register("newPassword")} />
              </Field>
              <Field label="Repeat the new password" error={pwForm.formState.errors.confirm?.message}>
                <PasswordInput autoComplete="new-password" {...pwForm.register("confirm")} />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" loading={changePw.isPending}>
                  Change password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
