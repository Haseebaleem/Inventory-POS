import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { homeFor, useAuthStore } from "@/store/auth.store";

export default function NotFoundPage() {
  useDocumentTitle("Page not found");
  const user = useAuthStore((s) => s.user);
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 py-16 text-center">
      <div className="space-y-4">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="size-7" />
        </div>
        <p className="num text-sm font-semibold text-primary">404</p>
        <h1 className="text-3xl font-semibold tracking-tight">This page is not on the shelf</h1>
        <p className="mx-auto max-w-sm text-muted-foreground">The address may be mistyped, or the page has moved.</p>
        <Link to={user ? homeFor(user.role) : "/"} className={buttonVariants({ variant: "brand" })}>
          <ArrowLeft /> {user ? "Back to the app" : "Back to the home page"}
        </Link>
      </div>
    </div>
  );
}
