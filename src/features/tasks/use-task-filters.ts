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

  const queryString = searchParams.toString();
  const dashboardHref = queryString ? `/?${queryString}` : "/";

  const setFilters = useCallback(
    (
      patch: Partial<TaskListParams>,
      mode: NavigationMode = "push",
    ) => {
      // Use the latest URL so a delayed search preserves newer filters.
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

    for (const key of ["search", "status", "priority", "page"]) {
      url.searchParams.delete(key);
    }

    commitUrl(url, "push");
  }, []);

  return {
    params,
    dashboardHref,
    setFilters,
    clearFilters,
  };
}