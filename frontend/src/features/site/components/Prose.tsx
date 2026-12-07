import type { ReactNode } from "react";

/** Page shell for long text pages (about, privacy, terms). */
export function ProsePage({ eyebrow, title, intro, updated, children }: { eyebrow: string; title: string; intro?: ReactNode; updated?: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {updated && <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>}
      {intro && <p className="mt-4 text-lg text-muted-foreground">{intro}</p>}
      <div className="mt-10 space-y-8 text-[15px] leading-relaxed [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:ml-5 [&_li]:list-disc [&_p]:text-muted-foreground [&_section>*+*]:mt-3 [&_ul]:space-y-1.5 [&_ul]:text-muted-foreground">
        {children}
      </div>
    </article>
  );
}
