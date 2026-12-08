"use client";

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
};

export function FilterSelect<T extends string>({
  id,
  label,
  value,
  options,
  onValueChange,
}: FilterSelectProps<T>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>

      <Select
        items={options}
        value={value}
        onValueChange={(nextValue) => {
          const selected = options.find(
            (option) => option.value === nextValue,
          );

          if (selected) {
            onValueChange(selected.value);
          }
        }}
      >
        <SelectTrigger id={id} className="h-9 w-full">
          <SelectValue />
        </SelectTrigger>

        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}