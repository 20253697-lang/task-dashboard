"use client";

import { useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

const DEBOUNCE_MS = 350;

type TaskSearchProps = {
  /** Committed search term. Source of truth lives in the parent (state/URL). */
  value: string;
  onSearch: (value: string) => void;
  onClearFilters: () => void;
};

/**
 * Search box with a debounced commit.
 *
 * Design: the <input> is *uncontrolled*. While the user types, the DOM owns
 * the text, so typing never triggers a React re-render of this component or
 * its parents. The parent only hears about the value once the user pauses.
 *
 * The tradeoff of an uncontrolled input is that we must sync it manually when
 * `value` changes for reasons other than our own typing (Clear filters,
 * back/forward navigation, a reset elsewhere). That sync is the subtle part;
 * see the effect below.
 */
export function TaskSearch({
  value,
  onSearch,
  onClearFilters,
}: TaskSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // The last value *we* pushed to the parent. It lets the sync effect tell
  // "the parent echoed back what I just sent" (ignore) apart from "something
  // else changed the value" (apply to the input). Without it, the echo of an
  // older commit can overwrite newer text the user is still typing.
  const lastCommitted = useRef(value);

  // Single place where a value leaves this component, so `lastCommitted`
  // can never drift out of step with what the parent received.
  const commit = useCallback(
    (raw: string) => {
      // Trim so whitespace-only input behaves like an empty search and
      // doesn't fire pointless filter changes or API calls.
      const next = raw.trim();
      lastCommitted.current = next;
      onSearch(next);
    },
    [onSearch],
  );

  const { schedule, cancel } = useDebouncedCallback(commit, DEBOUNCE_MS);

  // Sync input <- parent, but only for EXTERNAL changes.
  useEffect(() => {
    // Our own commit coming back through props. Do nothing: the input may
    // already hold newer characters than `value`, and cancelling/resetting
    // here would silently eat them.
    if (value === lastCommitted.current) return;

    // Genuine external change: it supersedes whatever is pending, so drop the
    // timer (otherwise it could resurrect the old term a moment later) and
    // mirror the new value into the DOM.
    lastCommitted.current = value;
    cancel();
    if (inputRef.current) inputRef.current.value = value;
  }, [value, cancel]);

  function handleClear() {
    // Order matters here:
    // 1. Cancel uncommitted keystrokes, or the timer could re-apply the
    //    search shortly after the user cleared everything.
    // 2. Update `lastCommitted` BEFORE notifying the parent, so the sync
    //    effect sees the resulting `value === ""` as our own change and
    //    doesn't redundantly fight it.
    cancel();
    lastCommitted.current = "";
    if (inputRef.current) inputRef.current.value = "";
    onClearFilters();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // Enter is an explicit "search now" signal; skip the debounce wait.
    if (event.key === "Enter") {
      cancel();
      commit(event.currentTarget.value);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="task-search">Search by title</Label>
        <Button
          type="button"
          variant="ghost"
          // NOTE: "xs" only exists in newer shadcn button variants. If your
          // generated button.tsx lacks it, use "sm" or add the variant.
          size="xs"
          onClick={handleClear}
        >
          Clear filters
        </Button>
      </div>

      <Input
        ref={inputRef}
        id="task-search"
        type="search"
        // defaultValue seeds the initial text only; after mount the effect
        // above is the only thing that writes to the DOM from props.
        defaultValue={value}
        placeholder="Search tasks…"
        maxLength={120}
        onChange={(event) => schedule(event.target.value)}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}