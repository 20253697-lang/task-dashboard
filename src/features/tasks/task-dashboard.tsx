"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { DeleteTaskDialog } from "./components/delete-task-dialog";
import { TaskFilters } from "./components/task-filters";
import { TaskList } from "./components/task-list";
import { TaskListSkeleton } from "./components/task-list-skeleton";
import { TaskPagination } from "./components/task-pagination";
import { useTasks } from "./hooks";
import type { Task } from "./schema";
import { toLocalDateString } from "./task-display";
import { useTaskFilters } from "./use-task-filters";
import { TaskRefreshButton } from "./components/task-refresh-button";

function useToday() {
  const [today, setToday] = useState(() =>
    toLocalDateString(new Date()),
  );

  useEffect(() => {
    function updateToday() {
      setToday(toLocalDateString(new Date()));
    }

    const interval = window.setInterval(updateToday, 60_000);
    document.addEventListener("visibilitychange", updateToday);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", updateToday);
    };
  }, []);

  return today;
}

export default function TaskDashboard() {
  const {
    params,
    dashboardHref,
    setFilters,
    clearFilters,
  } = useTaskFilters();

  const query = useTasks(params);
  const today = useToday();
  const data = query.data;

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const requestDelete = useCallback(
    (task: Task, trigger: HTMLButtonElement) => {
      deleteTriggerRef.current = trigger;
      setSelectedTask(task);
    },
    [],
  );

  const actualPage = data?.page;
  const placeholder = query.isPlaceholderData;

  useEffect(() => {
    // Deleting the final record on a page may make that page invalid.
    // Only authoritative results may correct the current URL.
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

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            Workspace
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Task dashboard
          </h1>
          <p className="text-muted-foreground">
            Organize your work and track what needs attention.
          </p>
        </div>

       <div className="flex flex-wrap gap-2">
  <TaskRefreshButton
    isFetching={query.isFetching}
    onRefresh={() => void query.refetch()}
  />

  <Link
    href={{
      pathname: "/tasks/new",
      query: { returnTo: dashboardHref },
    }}
    className={buttonVariants({ size: "lg" })}
  >
    New task
  </Link>
</div>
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
        <TaskListSkeleton count={params.pageSize} />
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
            <TaskList
              tasks={data.items}
              today={today}
              updating={query.isPlaceholderData}
              returnTo={dashboardHref}
              onDelete={requestDelete}
            />
          )}

          <TaskPagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            disabled={query.isFetching}
            onPageChange={(page) => setFilters({ page })}
          />
        </section>
      ) : null}

      <DeleteTaskDialog
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        finalFocus={() => {
          const trigger = deleteTriggerRef.current;

          // Cancel returns focus to the trigger. After deletion, that
          // button may be gone, so focus the stable dashboard heading.
          return trigger?.isConnected ? trigger : headingRef.current;
        }}
      />
    </main>
  );
}