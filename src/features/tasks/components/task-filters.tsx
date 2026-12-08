"use client";

import type { TaskListParams } from "../list-schema";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "../schema";
import { FilterSelect } from "./filter-select";
import { TaskSearch } from "./task-search";

const statusOptions = [
  { value: "all" as const, label: "All statuses" },
  ...TASK_STATUSES.map((value) => ({
    value,
    label: STATUS_LABELS[value],
  })),
];

const priorityOptions = [
  { value: "all" as const, label: "All priorities" },
  ...TASK_PRIORITIES.map((value) => ({
    value,
    label: PRIORITY_LABELS[value],
  })),
];

const sortOptions = [
  { value: "dueDate:asc", label: "Due date: earliest first" },
  { value: "dueDate:desc", label: "Due date: latest first" },
  { value: "createdAt:desc", label: "Created: newest first" },
  { value: "createdAt:asc", label: "Created: oldest first" },
] satisfies {
  value: `${TaskListParams["sortBy"]}:${TaskListParams["sortOrder"]}`;
  label: string;
}[];

type TaskFiltersProps = {
  params: TaskListParams;
  onChange: (
    patch: Partial<TaskListParams>,
    mode?: "push" | "replace",
  ) => void;
  onClear: () => void;
};

export function TaskFilters({
  params,
  onChange,
  onClear,
}: TaskFiltersProps) {
  return (
    <section
      aria-label="Task controls"
      className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <TaskSearch
        value={params.search}
        onSearch={(search) => onChange({ search }, "replace")}
        onClearFilters={onClear}
      />

      <FilterSelect
        id="task-status"
        label="Status"
        value={params.status}
        options={statusOptions}
        onValueChange={(status) => onChange({ status })}
      />

      <FilterSelect
        id="task-priority"
        label="Priority"
        value={params.priority}
        options={priorityOptions}
        onValueChange={(priority) => onChange({ priority })}
      />

      <FilterSelect
        id="task-sort"
        label="Sort tasks"
        value={`${params.sortBy}:${params.sortOrder}`}
        options={sortOptions}
        onValueChange={(value) => {
          // Explicit cases retain the validated literal types without casts.
          switch (value) {
            case "dueDate:asc":
              onChange({ sortBy: "dueDate", sortOrder: "asc" });
              break;
            case "dueDate:desc":
              onChange({ sortBy: "dueDate", sortOrder: "desc" });
              break;
            case "createdAt:asc":
              onChange({ sortBy: "createdAt", sortOrder: "asc" });
              break;
            case "createdAt:desc":
              onChange({ sortBy: "createdAt", sortOrder: "desc" });
              break;
          }
        }}
      />
    </section>
  );
}