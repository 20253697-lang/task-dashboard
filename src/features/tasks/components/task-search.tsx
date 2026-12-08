"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

type TaskSearchProps = {
  value: string;
  onSearch: (value: string) => void;
  onClearFilters: () => void;
};

export function TaskSearch({
  value,
  onSearch,
  onClearFilters,
}: TaskSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { schedule, cancel } = useDebouncedCallback(onSearch, 350);

  useEffect(() => {
    cancel();

    if (inputRef.current) {
      inputRef.current.value = value;
    }
  }, [value, cancel]);

  function clear() {
    // Cancel uncommitted input too; otherwise it could restore the search
    // shortly after the user cleared the filters.
    cancel();

    if (inputRef.current) {
      inputRef.current.value = "";
    }

    onClearFilters();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="task-search">Search by title</Label>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={clear}
        >
          Clear filters
        </Button>
      </div>

      <Input
        ref={inputRef}
        id="task-search"
        type="search"
        defaultValue={value}
        placeholder="Search tasks…"
        maxLength={120}
        onChange={(event) => schedule(event.target.value)}
      />
    </div>
  );
}