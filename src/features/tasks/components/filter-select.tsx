"use client";

import type { Ref } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type FilterOption<T extends string> = {
  value: T;
  label: string;
};

type FilterSelectProps<T extends string> = {
  id: string;
  label: string;
  value: T;
  options: FilterOption<T>[];
  onValueChange: (value: T) => void;
  onBlur?: () => void;
  triggerRef?: Ref<HTMLButtonElement>;
  error?: string;
  required?: boolean;
};

export function FilterSelect<T extends string>({
  id,
  label,
  value,
  options,
  onValueChange,
  onBlur,
  triggerRef,
  error,
  required = false,
}: FilterSelectProps<T>) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </Label>

      <Select
        items={options}
        value={value === "" ? null : value}
        onValueChange={(nextValue) => {
          const selected = options.find(
            (option) => option.value === nextValue,
          );

          if (selected) {
            onValueChange(selected.value);
          }
        }}
      >
        <SelectTrigger
          ref={triggerRef}
          id={id}
          className="h-9 w-full"
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          aria-required={required}
        >
          <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
        </SelectTrigger>

        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}