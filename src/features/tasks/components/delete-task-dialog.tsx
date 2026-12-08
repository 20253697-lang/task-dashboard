"use client";

import { useRef } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeleteTask } from "../hooks";
import type { Task } from "../schema";

type DeleteTaskDialogProps = {
  task: Task | null;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
};

export function DeleteTaskDialog({
  task,
  onClose,
  finalFocus,
}: DeleteTaskDialogProps) {
  const deletion = useDeleteTask();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const submittingRef = useRef(false);

  function close() {
    deletion.reset();
    onClose();
  }

  async function confirmDelete() {
    // The ref also blocks a second click before React renders the pending
    // state. Deletion itself is not retried automatically.
    if (!task || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    try {
      await deletion.mutateAsync(task.id);
      toast.success("Task deleted.");
      close();
    } catch {
      // The mutation exposes the error below. Keep the dialog open so
      // users can retry without losing the task they selected.
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <AlertDialog
      open={task !== null}
      onOpenChange={(open, details) => {
        if (!open) {
          if (submittingRef.current) {
            details.cancel();
            return;
          }

          close();
        }
      }}
    >
      <AlertDialogContent
        initialFocus={cancelRef}
        finalFocus={finalFocus}
        aria-busy={deletion.isPending}
        className="max-w-[calc(100vw-2rem)] sm:max-w-sm"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete task?</AlertDialogTitle>
          <AlertDialogDescription>
            Delete “{task?.title ?? "this task"}”? This action cannot be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {deletion.isError && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {deletion.error.message}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel
            ref={cancelRef}
            disabled={deletion.isPending}
          >
            Cancel
          </AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            disabled={deletion.isPending}
            onClick={() => void confirmDelete()}
          >
            {deletion.isPending ? "Deleting…" : "Delete task"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}