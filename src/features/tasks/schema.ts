import { z } from "zod";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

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
  dueDate: z.iso.date({
    error: "Enter a valid due date.",
  }),
  assignedUserId: z
    .string()
    .min(1, "Select an assigned user.")
    .refine(
      (id) => USERS.some((user) => user.id === id),
      "Select a valid assigned user.",
    ),
});

export const taskSchema = taskFormSchema.extend({
  id: z.string().uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskStatus = Task["status"];
export type TaskPriority = Task["priority"];
