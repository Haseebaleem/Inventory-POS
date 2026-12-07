import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, Mail, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/components/forms/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_EMAIL } from "@/config/env";
import { inboxApi } from "@/features/inbox/services/inbox.api";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { errorMessage } from "@/services/api-client";

const TOPICS = [
  { value: "general", label: "A general question" },
  { value: "demo", label: "A walk-through of the demo" },
  { value: "pricing", label: "Using it in my shop" },
  { value: "support", label: "Something does not work" },
] as const;

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email").trim(),
  company: z.string().trim().max(120),
  topic: z.enum(["general", "demo", "pricing", "support"]),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(3000),
  website: z.string().max(0),
});
type Values = z.infer<typeof schema>;

export default function ContactPage() {
  useDocumentTitle("Contact");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", company: "", topic: "general", message: "", website: "" } });
  const { register, control, handleSubmit, formState } = form;
  const errors = formState.errors;

  const onSubmit = handleSubmit(async (v) => {
    setError(undefined);
    try {
      await inboxApi.send({ ...v, company: v.company || undefined, website: v.website || undefined });
      setSent(true);
      form.reset();
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-primary">Contact</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Talk to us</h1>
          <p className="mt-3 text-muted-foreground">Questions about the app, a walk-through, or an idea for your shop. Messages land in the owner's inbox inside the app.</p>
        </div>
        <ul className="space-y-4 text-sm">
          <li className="flex gap-3">
            <Mail className="mt-0.5 size-5 text-primary" />
            <span>
              <span className="block font-medium">Email</span>
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-muted-foreground hover:text-primary">
                {CONTACT_EMAIL}
              </a>
            </span>
          </li>
          <li className="flex gap-3">
            <Clock className="mt-0.5 size-5 text-primary" />
            <span>
              <span className="block font-medium">Reply time</span>
              <span className="text-muted-foreground">Usually within two working days.</span>
            </span>
          </li>
          <li className="flex gap-3">
            <MessageSquare className="mt-0.5 size-5 text-primary" />
            <span>
              <span className="block font-medium">Try it first</span>
              <span className="text-muted-foreground">The demo answers most questions: sign in as the owner and open Inbox to see this form's messages arrive.</span>
            </span>
          </li>
        </ul>
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-elev sm:p-8">
        {sent ? (
          <div className="grid place-items-center gap-3 py-12 text-center" role="status">
            <CheckCircle2 className="size-12 text-success" />
            <h2 className="text-xl font-semibold">Message sent</h2>
            <p className="max-w-sm text-sm text-muted-foreground">Thank you. We will reply to the email you gave.</p>
            <Button variant="outline" onClick={() => setSent(false)}>
              Send another
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label="Name" error={errors.name?.message}>
              <Input autoComplete="name" {...register("name")} />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <Input type="email" autoComplete="email" {...register("email")} />
            </Field>
            <Field label="Shop or company" optional error={errors.company?.message}>
              <Input autoComplete="organization" {...register("company")} />
            </Field>
            <Field label="Topic">
              <Controller control={control} name="topic" render={({ field }) => <Select value={field.value} onChange={field.onChange} options={[...TOPICS]} />} />
            </Field>
            <Field label="Message" error={errors.message?.message} className="sm:col-span-2">
              <Textarea rows={6} maxLength={3000} {...register("message")} />
            </Field>
            {/* Honeypot: hidden from people, filled by bots. */}
            <div className="hidden" aria-hidden>
              <label>
                Website <input tabIndex={-1} autoComplete="off" {...register("website")} />
              </label>
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <p className="text-xs text-muted-foreground">We only use your details to reply.</p>
              <Button type="submit" variant="brand" loading={formState.isSubmitting}>
                Send message
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
