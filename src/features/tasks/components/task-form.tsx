"use client";

import { useEffect, useId, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "../api";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  USERS,
  taskFormSchema,
  type TaskFormValues,
} from "../schema";
import { FilterSelect, type FilterOption } from "./filter-select";

const selectFields = [
  {
    name: "status",
    label: "Status",
    options: TASK_STATUSES.map((value) => ({
      value,
      label: STATUS_LABELS[value],
    })),
  },
  {
    name: "priority",
    label: "Priority",
    options: TASK_PRIORITIES.map((value) => ({
      value,
      label: PRIORITY_LABELS[value],
    })),
  },
  {
    name: "assignedUserId",
    label: "Assigned user",
    options: USERS.map((user) => ({
      value: user.id,
      label: user.name,
    })),
  },
] satisfies {
  name: "status" | "priority" | "assignedUserId";
  label: string;
  options: FilterOption<string>[];
}[];

const formFieldNames = taskFormSchema.keyof();

type TaskFormProps = {
  defaultValues: TaskFormValues;
  submitLabel: string;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  onCancel: () => void;
};

type FocusTarget = keyof TaskFormValues | "summary";

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function TaskForm({
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  // Next.js can retain hidden pages during navigation. Each form needs
  // unique IDs so labels never point to another mounted form's controls.
  const formId = useId();
  const titleId = `${formId}-title`;
  const descriptionId = `${formId}-description`;
  const dueDateId = `${formId}-due-date`;
  const titleErrorId = `${titleId}-error`;
  const descriptionErrorId = `${descriptionId}-error`;
  const dueDateErrorId = `${dueDateId}-error`;
  const dueDateHelpId = `${dueDateId}-help`;

  const {
    register,
    control,
    handleSubmit,
    clearErrors,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues,
    mode: "onBlur",
    shouldFocusError: true,
  });

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<FocusTarget | null>(null);
  const serverErrorMessage = errors.root?.server?.message;

  useEffect(() => {
    if (isSubmitting || !serverErrorMessage) {
      return;
    }

    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;

    // Restore focus only after the fieldset has been re-enabled.
    if (target === "summary") {
      errorSummaryRef.current?.focus();
    } else if (target) {
      setFocus(target);
    }
  }, [isSubmitting, serverErrorMessage, setFocus]);

  async function submit(values: TaskFormValues) {
    pendingFocusRef.current = null;
    clearErrors();

    try {
      await onSubmit(values);
    } catch (error) {
      let firstField: keyof TaskFormValues | undefined;

      if (error instanceof ApiError) {
        for (const [name, messages] of Object.entries(error.fieldErrors)) {
          const field = formFieldNames.safeParse(name);
          const message = messages[0];

          if (field.success && message) {
            setError(field.data, {
              type: "server",
              message,
            });

            firstField ??= field.data;
          }
        }
      }

      pendingFocusRef.current = firstField ?? "summary";

      setError("root.server", {
        type: "server",
        message:
          error instanceof Error
            ? error.message
            : "The task could not be saved. Please try again.",
      });
    }
  }

  function cancel() {
    if (
      isDirty &&
      !window.confirm("Discard your unsaved task changes?")
    ) {
      return;
    }

    onCancel();
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(submit)(event);
      }}
      aria-busy={isSubmitting}
      className="space-y-6"
    >
      {serverErrorMessage && (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {serverErrorMessage}
        </div>
      )}

      <fieldset disabled={isSubmitting} className="space-y-6">
        <legend className="sr-only">Task details</legend>

        <div className="space-y-2">
          <Label htmlFor={titleId}>
            Title <span aria-hidden="true">*</span>
          </Label>
          <Input
            id={titleId}
            {...register("title")}
            placeholder="What needs to be done?"
            aria-required="true"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? titleErrorId : undefined}
          />
          <FieldError
            id={titleErrorId}
            message={errors.title?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={descriptionId}>Description</Label>
          <Textarea
            id={descriptionId}
            {...register("description")}
            placeholder="Add context, requirements, or useful details."
            rows={5}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? descriptionErrorId : undefined
            }
          />
          <FieldError
            id={descriptionErrorId}
            message={errors.description?.message}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {selectFields.map((definition) => (
            <Controller
              key={definition.name}
              name={definition.name}
              control={control}
              render={({ field, fieldState }) => (
                <FilterSelect<string>
                  id={`${formId}-${definition.name}`}
                  label={definition.label}
                  value={field.value}
                  options={definition.options}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  triggerRef={field.ref}
                  error={fieldState.error?.message}
                  required
                />
              )}
            />
          ))}

          <div className="space-y-2">
            <Label htmlFor={dueDateId}>
              Due date <span aria-hidden="true">*</span>
            </Label>
            <Input
              id={dueDateId}
              type="date"
              {...register("dueDate")}
              aria-required="true"
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={
                errors.dueDate
                  ? `${dueDateHelpId} ${dueDateErrorId}`
                  : dueDateHelpId
              }
            />
            <p
              id={dueDateHelpId}
              className="text-xs text-muted-foreground"
            >
              Past deadlines are allowed for overdue tasks.
            </p>
            <FieldError
              id={dueDateErrorId}
              message={errors.dueDate?.message}
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
          <Button type="button" variant="outline" onClick={cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : submitLabel}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}