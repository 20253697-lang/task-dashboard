import type { Task, TaskFormValues } from "./schema";

export const EMPTY_TASK_VALUES: TaskFormValues = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  assignedUserId: "",
};

export function toTaskFormValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    assignedUserId: task.assignedUserId,
  };
}