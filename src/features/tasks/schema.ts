import { z } from "zod";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

// The demo uses a fixed user directory. Keep it separate from task records
// so names can change without rewriting every assigned task.
export const USERS = [
  { id: "user-1", name: "Alex Morgan" },
  { id: "user-2", name: "Sam Taylor" },
  { id: "user-3", name: "Jordan Lee" },
] as const;

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a task title.")
    .max(120, "Title must be 120 characters or fewer."),

  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer."),

  status: z.enum(TASK_STATUSES, {
    error: "Select a valid status.",
  }),

  priority: z.enum(TASK_PRIORITIES, {
    error: "Select a valid priority.",
  }),

  // Keep deadlines as date-only strings. Converting them to UTC timestamps
  // would introduce timezone shifts when displaying the selected day.
  // Past dates are valid because overdue tasks must remain editable.
  dueDate: z.iso.date({
    error: "Enter a valid due date.",
  }),

  assignedUserId: z
    .string()
    .min(1, "Select an assigned user.")
    .refine(
      (id) => id === "" || USERS.some((user) => user.id === id),
      "Select a valid assigned user.",
    ),
});

// IDs and timestamps belong to the API, not to user-editable form values.
export const taskSchema = taskFormSchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskStatus = Task["status"];
export type TaskPriority = Task["priority"];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};