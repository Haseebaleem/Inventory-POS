import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/services/api-client";
import { useThemeStore } from "@/store/theme.store";

function makeClient() {
  return new QueryClient({
    queryCache: new QueryCache(),
    defaultOptions: {
      queries: {
        staleTime: 20_000,
        refetchOnWindowFocus: true,
        // Retry network blips, never 4xx answers.
        retry: (count, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && count < 2,
      },
      mutations: { retry: false },
    },
  });
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(makeClient);
  const theme = useThemeStore((s) => s.theme);
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider delay={300}>
        {children}
        <Toaster theme={theme} position="top-right" closeButton richColors={false} toastOptions={{ className: "app-toast" }} />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
