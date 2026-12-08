"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "./api";
import { TaskForm } from "./components/task-form";
import {
  EMPTY_TASK_VALUES,
  toTaskFormValues,
} from "./form-values";
import {
  useCreateTask,
  useTask,
  useUpdateTask,
} from "./hooks";
import type { TaskFormValues } from "./schema";

type TaskEditorShellProps = {
  title: string;
  children: ReactNode;
};

function TaskEditorShell({
  title,
  children,
}: TaskEditorShellProps) {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="text-muted-foreground">
          Fields marked with * are required.
        </p>
      </header>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        {children}
      </section>
    </main>
  );
}

export function CreateTask() {
  const router = useRouter();
  const createTask = useCreateTask();

  async function save(values: TaskFormValues): Promise<void> {
    await createTask.mutateAsync(values);
    toast.success("Task created.");

    // A completed form should not remain the next Back destination.
    router.replace("/");
  }

  return (
    <TaskEditorShell title="Create task">
      <TaskForm
        defaultValues={EMPTY_TASK_VALUES}
        submitLabel="Create task"
        onSubmit={save}
        onCancel={() => router.replace("/")}
      />
    </TaskEditorShell>
  );
}

export function EditTask({ taskId }: { taskId: string }) {
  const router = useRouter();

  const taskQuery = useTask(taskId, {
    // The form owns a draft. Automatically refetching on tab focus or
    // reconnect cannot safely merge remote changes into that draft.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const updateTask = useUpdateTask();

  async function save(values: TaskFormValues): Promise<void> {
    await updateTask.mutateAsync({ id: taskId, values });
    toast.success("Task updated.");
    router.replace("/");
  }

  if (taskQuery.isPending) {
    return (
      <main
        aria-busy="true"
        className="mx-auto w-full max-w-2xl space-y-5 p-6"
      >
        <p role="status" className="text-sm text-muted-foreground">
          Loading task…
        </p>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </main>
    );
  }

  // A failed background refetch can coexist with cached data. Only an
  // initial failure without data should replace the editor.
  if (!taskQuery.data) {
    const missing =
      taskQuery.error instanceof ApiError &&
      taskQuery.error.status === 404;

    return (
      <main className="mx-auto w-full max-w-2xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold">
          {missing ? "Task not found" : "Unable to load task"}
        </h1>

        <p role="alert" className="text-muted-foreground">
          {taskQuery.error?.message ?? "The task could not be loaded."}
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => router.replace("/")}
          >
            Back to dashboard
          </Button>

          {!missing && (
            <Button
              disabled={taskQuery.isFetching}
              onClick={() => void taskQuery.refetch()}
            >
              Try again
            </Button>
          )}
        </div>
      </main>
    );
  }

  return (
    <TaskEditorShell title="Edit task">
      {taskQuery.isError && (
        <p
          role="alert"
          className="mb-5 rounded-lg border p-3 text-sm text-muted-foreground"
        >
          The latest task details could not be refreshed. Your edits
          are still available below.
        </p>
      )}

      <TaskForm
        key={taskId}
        defaultValues={toTaskFormValues(taskQuery.data)}
        submitLabel="Save changes"
        onSubmit={save}
        onCancel={() => router.replace("/")}
      />
    </TaskEditorShell>
  );
}

type TaskEditorProps =
  | { mode: "create" }
  | { mode: "edit"; taskId: string };

export default function TaskEditor(props: TaskEditorProps) {
  return props.mode === "create" ? (
    <CreateTask />
  ) : (
    <EditTask key={props.taskId} taskId={props.taskId} />
  );
}