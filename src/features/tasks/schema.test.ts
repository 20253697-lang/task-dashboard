import { describe, expect, it } from "vitest";
import { taskFormSchema, type TaskFormValues } from "./schema";

const validTask: TaskFormValues = {
  title: "Review dashboard",
  description: "Check mobile layouts.",
  status: "todo",
  priority: "medium",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
};

describe("taskFormSchema", () => {
  it("accepts a valid task", () => {
    expect(taskFormSchema.safeParse(validTask).success).toBe(true);
  });

  it("trims title and description", () => {
    const result = taskFormSchema.parse({
      ...validTask,
      title: "  Review dashboard  ",
      description: "  Check mobile layouts.  ",
    });

    expect(result.title).toBe("Review dashboard");
    expect(result.description).toBe("Check mobile layouts.");
  });

  it("allows an empty description", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        description: "",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["blank title", { title: "   " }],
    ["long title", { title: "x".repeat(121) }],
    ["long description", { description: "x".repeat(2001) }],
    ["invalid status", { status: "unknown" }],
    ["invalid priority", { priority: "urgent" }],
    ["missing due date", { dueDate: "" }],
    ["impossible due date", { dueDate: "2026-02-30" }],
    ["missing assignee", { assignedUserId: "" }],
    ["unknown assignee", { assignedUserId: "unknown" }],
  ])("rejects %s", (_name, overrides) => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        ...overrides,
      }).success,
    ).toBe(false);
  });

  it("allows overdue tasks", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        dueDate: "2020-01-01",
      }).success,
    ).toBe(true);
  });
});
