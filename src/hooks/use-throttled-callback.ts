"use client";

import { useCallback, useEffect, useRef } from "react";

export function useThrottledCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  interval: number,
) {
  const callbackRef = useRef(callback);
  const lastRunRef = useRef<number | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useCallback(
    (...args: TArgs) => {
      const now = performance.now();

      if (
        lastRunRef.current !== null &&
        now - lastRunRef.current < interval
      ) {
        return;
      }

      // Record execution before invoking the callback to block reentrant
      // calls as well as rapid repeated user interactions.
      lastRunRef.current = now;
      callbackRef.current(...args);
    },
    [interval],
  );
}