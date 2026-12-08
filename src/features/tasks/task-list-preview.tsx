"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTasks } from "@/features/tasks/hooks";
import { taskListParamsSchema } from "@/features/tasks/list-schema";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
} from "@/features/tasks/schema";

const initialParams = taskListParamsSchema.parse({});

export default function HomePage() {
  const tasksQuery = useTasks(initialParams);
  const data = tasksQuery.data;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">
          Task dashboard
        </h1>
        <p className="mt-2 text-muted-foreground">
          Organize your work and track what needs attention.
        </p>
      </header>

      {tasksQuery.isPending ? (
        <section
          role="status"
          aria-label="Loading tasks"
          aria-busy="true"
          className="space-y-3"
        >
          <span className="sr-only">Loading tasks…</span>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </section>
      ) : (
        <>
          {tasksQuery.isError && (
            <section className="space-y-3 rounded-lg border p-4">
              <p role="alert" className="text-sm">
                {tasksQuery.error.message}
              </p>
              <Button
                disabled={tasksQuery.isFetching}
                onClick={() => void tasksQuery.refetch()}
              >
                Try again
              </Button>
            </section>
          )}

          {data && (
            <section
              aria-label="Tasks"
              aria-busy={tasksQuery.isFetching}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  Showing {data.items.length} of {data.total} tasks
                </p>
                <p
                  role="status"
                  className="min-h-5 text-sm text-muted-foreground"
                >
                  {tasksQuery.isFetching ? "Updating tasks…" : ""}
                </p>
              </div>

              {data.total === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <h2 className="font-medium">No tasks yet</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Your task list is ready for a fresh start.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {data.items.map((task) => (
                    <li
                      key={task.id}
                      className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-2">
                        <h2 className="break-words font-medium">
                          {task.title}
                        </h2>
                        {task.description && (
                          <p className="break-words text-sm text-muted-foreground">
                            {task.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="rounded-md bg-secondary px-2 py-1">
                            {STATUS_LABELS[task.status]}
                          </span>
                          <span className="rounded-md bg-secondary px-2 py-1">
                            {PRIORITY_LABELS[task.priority]} priority
                          </span>
                        </div>
                      </div>

                      <p className="shrink-0 text-sm text-muted-foreground">
                        Due{" "}
                        <time dateTime={task.dueDate}>
                          {task.dueDate}
                        </time>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}