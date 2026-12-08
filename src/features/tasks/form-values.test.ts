import { describe, expect, it } from "vitest";
import {
  EMPTY_TASK_VALUES,
  toTaskFormValues,
} from "./form-values";
import type { Task } from "./schema";

const task: Task = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "Review dashboard",
  description: "Check mobile layouts.",
  status: "in_progress",
  priority: "high",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
  createdAt: "2026-12-08T12:00:00Z",
  updatedAt: "2026-12-08T12:00:00Z",
};

describe("task form values", () => {
  it("maps only user-editable fields", () => {
    expect(toTaskFormValues(task)).toEqual({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assignedUserId: task.assignedUserId,
    });
  });

  it("does not include API-generated metadata", () => {
    const values = toTaskFormValues(task);

    expect(values).not.toHaveProperty("id");
    expect(values).not.toHaveProperty("createdAt");
    expect(values).not.toHaveProperty("updatedAt");
  });

  it("returns independent form values", () => {
    const values = toTaskFormValues(task);
    values.title = "Edited locally";

    expect(task.title).toBe("Review dashboard");
  });

  it("starts new tasks with empty required user inputs", () => {
    expect(EMPTY_TASK_VALUES).toMatchObject({
      title: "",
      dueDate: "",
      assignedUserId: "",
      status: "todo",
      priority: "medium",
    });
  });
});