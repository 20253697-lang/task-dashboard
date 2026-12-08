"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  readDashboardParams,
  updateDashboardParams,
} from "./dashboard-params";
import type { TaskListParams } from "./list-schema";

type NavigationMode = "push" | "replace";

function commitUrl(url: URL, mode: NavigationMode) {
  if (mode === "replace") {
    window.history.replaceState(null, "", url);
  } else {
    window.history.pushState(null, "", url);
  }
}

export function useTaskFilters() {
  const searchParams = useSearchParams();
  const params = readDashboardParams(searchParams);

  const setFilters = useCallback(
    (
      patch: Partial<TaskListParams>,
      mode: NavigationMode = "push",
    ) => {
      // Read at invocation time so a delayed search preserves filters
      // selected after the user started typing.
      const url = new URL(window.location.href);

      url.search = updateDashboardParams(
        url.searchParams,
        patch,
      ).toString();

      commitUrl(url, mode);
    },
    [],
  );

  const clearFilters = useCallback(() => {
    const url = new URL(window.location.href);

    // Clearing filters preserves the user's sort and page-size preferences.
    for (const key of ["search", "status", "priority", "page"]) {
      url.searchParams.delete(key);
    }

    commitUrl(url, "push");
  }, []);

  return { params, setFilters, clearFilters };
}