"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { AppErrorBoundary } from "@/components/shared/app-error-boundary";
import { Skeleton } from "@/components/ui/skeleton";

const BrowserProviders = dynamic(
  () => import("./browser-providers").then((module) => module.Providers),
  {
    ssr: false,
    loading: () => (
      <main
        className="mx-auto w-full max-w-5xl space-y-6 p-6"
        aria-busy="true"
        aria-label="Loading task dashboard"
      >
        <p role="status" className="text-sm text-muted-foreground">
          Loading dashboard…
        </p>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </main>
    ),
  },
);

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppErrorBoundary>
      <BrowserProviders>{children}</BrowserProviders>
    </AppErrorBoundary>
  );
}