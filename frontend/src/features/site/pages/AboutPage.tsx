import { ArrowRight, Code2, Database, Gauge, Lock } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { SITE } from "@/constants/site";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ProsePage } from "../components/Prose";

const STACK = [
  { icon: Code2, title: "Front end", body: "React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Base UI. Every page is its own download." },
  { icon: Database, title: "Back end", body: "Node.js with Express 5, Prisma 7 on PostgreSQL, Zod validation on every request, Redis for caching." },
  { icon: Lock, title: "Safety", body: "Row locks on every sale, an audit log of every change, rate-limited sign-in, roles checked on the server." },
  { icon: Gauge, title: "Speed", body: "Reports are cached and cleared on every write; the till searches as you type and works with a scanner." },
];

export default function AboutPage() {
  useDocumentTitle("About");
  return (
    <ProsePage eyebrow="About" title="A point of sale that respects small shops" intro={SITE.description}>
      <section>
        <h2>Why it exists</h2>
        <p>
          Most corner shops run on a notebook and memory. Stock runs out without warning, the end-of-day count never quite matches, and nobody
          knows which products actually make money. Inventory-POS puts the till, the stock room and the numbers in one place that works on the
          phone already in the shopkeeper's pocket.
        </p>
      </section>
      <section>
        <h2>What makes it different</h2>
        <ul>
          <li>Every sale stores the cost of each item at that moment, so profit stays correct after you change a price.</li>
          <li>Stock is a ledger, not a number someone types: deliveries, sales, refunds, damage and counts each leave a line.</li>
          <li>Two tills can never sell the same last unit: the database locks the rows a sale takes.</li>
          <li>Cashiers see only what they need; the owner sees everything, and every change is in the audit log.</li>
        </ul>
      </section>
      <section>
        <h2>How it is built</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {STACK.map((s) => (
            <div key={s.title} className="rounded-xl border bg-card p-4 shadow-elev">
              <s.icon className="size-5 text-primary" />
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm">{s.body}</p>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>A portfolio project</h2>
        <p>
          This is a working demonstration, not a commercial service. The demo shop is reset every night. The source code is on{" "}
          <a href={SITE.github} target="_blank" rel="noreferrer" className="text-primary hover:underline">
            GitHub
          </a>
          .
        </p>
        <Link to="/login" className={buttonVariants({ variant: "brand" })}>
          Try the demo <ArrowRight />
        </Link>
      </section>
    </ProsePage>
  );
}
