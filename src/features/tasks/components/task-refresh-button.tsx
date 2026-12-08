"use client";

import { Button } from "@/components/ui/button";
import { useThrottledCallback } from "@/hooks/use-throttled-callback";

type TaskRefreshButtonProps = {
  isFetching: boolean;
  onRefresh: () => void;
};

export function TaskRefreshButton({
  isFetching,
  onRefresh,
}: TaskRefreshButtonProps) {
  const refresh = useThrottledCallback(() => {
    if (!isFetching) {
      onRefresh();
    }
  }, 1000);

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isFetching}
      onClick={() => refresh()}
    >
      {isFetching ? "Refreshing…" : "Refresh tasks"}
    </Button>
  );
}