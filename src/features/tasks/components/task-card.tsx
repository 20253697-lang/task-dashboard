"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Task,
} from "../schema";
import {
  formatDueDate,
  getAssigneeName,
  isTaskOverdue,
} from "../task-display";

type TaskCardProps = {
  task: Task;
  today: string;
  returnTo: string;
  actionsDisabled: boolean;
  onDelete: (task: Task, trigger: HTMLButtonElement) => void;
};

export function TaskCard({
  task,
  today,
  returnTo,
  actionsDisabled,
  onDelete,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task, today);

  return (
    <li className="flex min-w-0 flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm motion-reduce:transition-none">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-md bg-secondary px-2 py-1">
          {STATUS_LABELS[task.status]}
        </span>
        <span className="rounded-md bg-secondary px-2 py-1">
          {PRIORITY_LABELS[task.priority]} priority
        </span>
        {overdue && (
          <span className="rounded-md bg-destructive/10 px-2 py-1 font-medium text-destructive">
            Overdue
          </span>
        )}
      </div>

      <h2 className="mt-4 break-words font-semibold">{task.title}</h2>

      <p className="mt-2 flex-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
        {task.description || "No description provided."}
      </p>

      <div className="mt-5 flex flex-wrap justify-between gap-2 border-t pt-3 text-sm">
        <span className="text-muted-foreground">
          {getAssigneeName(task.assignedUserId)}
        </span>
        <span className={overdue ? "text-destructive" : "text-muted-foreground"}>
          Due{" "}
          <time dateTime={task.dueDate}>
            {formatDueDate(task.dueDate)}
          </time>
        </span>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        {actionsDisabled ? (
          <Button variant="outline" size="sm" disabled>
            Edit
          </Button>
        ) : (
          <Link
            href={{
              pathname: `/tasks/${task.id}/edit`,
              query: { returnTo },
            }}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
            })}
            aria-label={`Edit ${task.title}`}
          >
            Edit
          </Link>
        )}

        <Button
          variant="destructive"
          size="sm"
          disabled={actionsDisabled}
          aria-label={`Delete ${task.title}`}
          onClick={(event) => onDelete(task, event.currentTarget)}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}