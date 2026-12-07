import { zodResolver } from "@hookform/resolvers/zod";
import { Info, LogIn } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router";
import { z } from "zod";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth.store";
import { DemoAccounts } from "../components/DemoAccounts";
import { useLogin } from "../hooks/useAuth";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email").email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const [params] = useSearchParams();
  const reason = useAuthStore((s) => s.signOutReason);
  const clearReason = useAuthStore((s) => s.clearReason);
  const [filled, setFilled] = useState<{ name: string; position: string } | null>(null);
  const login = useLogin(params.get("next"));
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    document.title = "Sign in · Inventory-POS";
    return () => clearReason();
  }, [clearReason]);

  const serverError = login.error instanceof ApiError ? login.error.message : login.error ? "Could not sign in. Try again." : null;

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to your shop</h1>
        <p className="text-sm text-muted-foreground">Owners get the full back office; cashiers go straight to the till.</p>
      </div>

      {reason === "expired" && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning">
          <Info className="size-4 shrink-0" /> Your session ended. Please sign in again.
        </div>
      )}

      <DemoAccounts
        selected={form.watch("email")}
        onPick={(a, position) => {
          form.setValue("email", a.email, { shouldValidate: true });
          form.setValue("password", a.password, { shouldValidate: true });
          setFilled({ name: a.name, position });
          login.reset();
        }}
      />

      <form className="space-y-4" noValidate onSubmit={form.handleSubmit((v) => login.mutate(v))}>
        <Field label="Email" error={form.formState.errors.email?.message}>
          <Input type="email" autoComplete="username" placeholder="you@shop.com" {...form.register("email")} />
        </Field>
        <Field label="Password" error={form.formState.errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...form.register("password")} />
        </Field>
        {filled && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Filled in: <span className="font-medium text-foreground">{filled.name}</span>
            {filled.position && ` (${filled.position})`}
          </p>
        )}
        {serverError && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {serverError}
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" loading={login.isPending}>
          {!login.isPending && <LogIn />} Sign in
        </Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">No sign-up here: the owner creates every cashier account, the way a real shop works.</p>
    </div>
  );
}
