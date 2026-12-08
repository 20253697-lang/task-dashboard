"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskFilters } from "./components/task-filters";
import { useTasks } from "./hooks";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  USERS,
} from "./schema";
import { useTaskFilters } from "./use-task-filters";

export default function TaskDashboard() {
  const { params, setFilters, clearFilters } = useTaskFilters();
  const query = useTasks(params);
  const data = query.data;

  const actualPage = data?.page;
  const placeholder = query.isPlaceholderData;

  useEffect(() => {
    // Correct stale bookmarked pages after the API clamps pagination.
    // Placeholder data belongs to the previous query and must not change
    // the URL for the current request.
    if (
      actualPage !== undefined &&
      !placeholder &&
      actualPage !== params.page
    ) {
      setFilters({ page: actualPage }, "replace");
    }
  }, [actualPage, placeholder, params.page, setFilters]);

  const hasFilters =
    params.search !== "" ||
    params.status !== "all" ||
    params.priority !== "all";

  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">
          Workspace
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Task dashboard
        </h1>
        <p className="text-muted-foreground">
          Organize your work and track what needs attention.
        </p>
      </header>

      <TaskFilters
        params={params}
        onChange={setFilters}
        onClear={clearFilters}
      />

      {query.isError && (
        <section className="space-y-3 rounded-xl border p-4">
          <p role="alert" className="text-sm">
            {query.error.message}
          </p>
          <Button
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </section>
      )}

      {query.isPending ? (
        <section
          aria-label="Loading tasks"
          aria-busy="true"
          className="grid gap-4 md:grid-cols-2"
        >
          <span role="status" className="sr-only">
            Loading tasks…
          </span>
          {Array.from({ length: params.pageSize }, (_, index) => (
            <Skeleton key={index} className="h-44 rounded-xl" />
          ))}
        </section>
      ) : data ? (
        <section
          aria-label="Task results"
          aria-busy={query.isFetching}
          className="space-y-4"
        >
          <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
            <p>
              {data.total} {data.total === 1 ? "task" : "tasks"}
              {hasFilters ? " matching your filters" : ""}
            </p>
            <p role="status" className="min-h-5">
              {query.isFetching ? "Updating results…" : ""}
            </p>
          </div>

          {data.total === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <h2 className="text-lg font-medium">
                {hasFilters ? "No matching tasks" : "No tasks yet"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {hasFilters
                  ? "Try another search or clear your filters."
                  : "Your workspace is ready for its first task."}
              </p>
            </div>
          ) : (
            <ul
              className={`grid gap-4 transition-opacity motion-reduce:transition-none md:grid-cols-2 ${
                query.isPlaceholderData ? "opacity-60" : "opacity-100"
              }`}
            >
              {data.items.map((task) => {
                const assignee = USERS.find(
                  (user) => user.id === task.assignedUserId,
                );

                return (
                  <li
                    key={task.id}
                    className="min-w-0 rounded-xl border bg-card p-5"
                  >
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="rounded-md bg-secondary px-2 py-1">
                        {STATUS_LABELS[task.status]}
                      </span>
                      <span className="rounded-md bg-secondary px-2 py-1">
                        {PRIORITY_LABELS[task.priority]} priority
                      </span>
                    </div>

                    <h2 className="mt-4 break-words font-semibold">
                      {task.title}
                    </h2>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                      {task.description || "No description provided."}
                    </p>

                    <div className="mt-5 flex flex-wrap justify-between gap-2 border-t pt-3 text-sm text-muted-foreground">
                      <span>{assignee?.name ?? "Unknown user"}</span>
                      <span>
                        Due{" "}
                        <time dateTime={task.dueDate}>
                          {task.dueDate}
                        </time>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {data.total > 0 && (
            <nav
              aria-label="Task pagination"
              className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
            >
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={query.isFetching || data.page <= 1}
                  onClick={() => setFilters({ page: data.page - 1 })}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={query.isFetching || data.page >= totalPages}
                  onClick={() => setFilters({ page: data.page + 1 })}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </section>
      ) : null}
    </main>
  );
}