import { z } from "zod";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskSchema,
} from "./schema";

export const taskListParamsSchema = z.object({
  search: z.string().trim().max(120).default(""),
  status: z.enum(["all", ...TASK_STATUSES]).default("all"),
  priority: z.enum(["all", ...TASK_PRIORITIES]).default("all"),
  sortBy: z.enum(["dueDate", "createdAt"]).default("dueDate"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(8),
});

export const taskListResponseSchema = z.object({
  items: z.array(taskSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});

export type TaskListParams = z.infer<typeof taskListParamsSchema>;
export type TaskListResponse = z.infer<typeof taskListResponseSchema>;