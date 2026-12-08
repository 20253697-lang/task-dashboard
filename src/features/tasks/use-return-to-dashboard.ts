"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getDashboardReturnTo } from "./return-navigation";

export function useReturnToDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const returnTo = getDashboardReturnTo(
    searchParams.get("returnTo"),
  );

  return useCallback(() => {
    router.replace(returnTo, { scroll: false });
  }, [router, returnTo]);
}