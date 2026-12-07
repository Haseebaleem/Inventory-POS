import { AlertTriangle } from "lucide-react";
import { Link, useRouteError } from "react-router";
import { Button } from "@/components/ui/button";

/** A chunk that fails to load (new deploy while the tab was open) or a render error. */
export function RouteError() {
  const error = useRouteError() as Error | undefined;
  const stale = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error?.message ?? "");
  return (
    <div className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="max-w-md space-y-4 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-xl bg-danger/12 text-danger">
          <AlertTriangle className="size-5" />
        </div>
        <h1 className="text-lg font-semibold">{stale ? "A new version is available" : "Something went wrong"}</h1>
        <p className="text-sm text-muted-foreground">{stale ? "Reload the page to get the latest version." : (error?.message ?? "Unexpected error")}</p>
        <div className="flex justify-center gap-2">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Link to="/" className="inline-flex h-9 items-center rounded-lg border bg-card px-4 text-sm font-medium hover:bg-accent">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
