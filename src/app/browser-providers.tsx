"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  ApiError,
  ApiResponseError,
} from "@/features/tasks/api";

type StartupState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; message: string };

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (failureCount, error) => {
              // Retrying invalid requests or malformed responses cannot
              // repair them. Transient failures get at most one retry.
              if (error instanceof ApiResponseError) {
                return false;
              }

              if (
                error instanceof ApiError &&
                error.status >= 400 &&
                error.status < 500
              ) {
                return false;
              }

              return failureCount < 1;
            },
          },
          mutations: {
            // Retrying writes automatically can create duplicate records.
            retry: false,
          },
        },
      }),
  );

  const [startup, setStartup] = useState<StartupState>({
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        // Import browser-only mocking code after hydration. The demo keeps
        // mocking enabled in production because it has no real backend.
        const { startMockApi } = await import("@/mocks/browser");
        await startMockApi();

        if (active) {
          setStartup({ status: "ready" });
        }
      } catch (error) {
        console.error("[mock API startup]", error);

        if (active) {
          setStartup({
            status: "error",
            message:
              "The demo API could not start. Check that service workers are available and try again.",
          });
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [attempt]);

  if (startup.status === "loading") {
    return (
      <main
        className="mx-auto w-full max-w-5xl space-y-6 p-6"
        aria-busy="true"
        aria-label="Starting task dashboard"
      >
        <p role="status" className="text-sm text-muted-foreground">
          Starting dashboard…
        </p>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (startup.status === "error") {
    return (
      <main className="mx-auto w-full max-w-lg space-y-4 p-6">
        <h1 className="text-xl font-semibold">
          Unable to start the dashboard
        </h1>
        <p role="alert" className="text-sm text-muted-foreground">
          {startup.message}
        </p>
        <Button
          onClick={() => {
            setStartup({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        >
          Try again
        </Button>
      </main>
    );
  }

  // Task components cannot mount until request interception is ready.
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}