import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeModeProvider } from "../helpers/themeMode";
import { TooltipProvider } from "../components/Tooltip";
import { Toaster } from "../components/Toaster";
import { ScrollToHashElement } from "../components/ScrollToHashElement";

/**
 * Root providers for the standalone build.
 *
 * Push listeners are intentionally not mounted here yet: the current
 * pushClient registers Floot's /floot-push-sw.js and uses Floot-managed
 * VAPID/native delivery. Re-enable notifications only after that subsystem
 * has been replaced with an independently hosted implementation.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60 * 1000 },
  },
});

export function StandaloneProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeModeProvider>
        <ScrollToHashElement />
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
      </ThemeModeProvider>
    </QueryClientProvider>
  );
}
