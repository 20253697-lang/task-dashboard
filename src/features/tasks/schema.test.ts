import { describe, expect, it } from "vitest";
import {
  taskFormSchema,
  taskSchema,
  type TaskFormValues,
} from "./schema";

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
    expect(taskFormSchema.parse(validTask)).toEqual(validTask);
  });

  it("trims surrounding whitespace from text fields", () => {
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

  it("allows overdue tasks to be edited", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        dueDate: "2020-01-01",
      }).success,
    ).toBe(true);
  });

  it("accepts a valid leap-day deadline", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        dueDate: "2028-02-29",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["blank title", { title: "   " }],
    ["long title", { title: "x".repeat(121) }],
    ["long description", { description: "x".repeat(2001) }],
    ["invalid status", { status: "unknown" }],
    ["invalid priority", { priority: "urgent" }],
    ["missing deadline", { dueDate: "" }],
    ["impossible deadline", { dueDate: "2026-02-30" }],
    [
      "timestamp instead of date",
      { dueDate: "2026-12-15T00:00:00Z" },
    ],
    ["missing assignee", { assignedUserId: "" }],
    ["unknown assignee", { assignedUserId: "unknown" }],
  ])("rejects %s", (_name, overrides) => {
    const result = taskFormSchema.safeParse({
      ...validTask,
      ...overrides,
    });

    expect(result.success).toBe(false);
  });

  it("rejects a deadline that would roll into the next month", () => {
    expect(
      taskFormSchema.safeParse({
        ...validTask,
        dueDate: "2026-02-31",
      }).success,
    ).toBe(false);
  });

  it("provides an actionable message for a blank title", () => {
    const result = taskFormSchema.safeParse({
      ...validTask,
      title: "   ",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["title"],
            message: "Enter a task title.",
          }),
        ]),
      );
    }
  });
});

describe("taskSchema", () => {
  const savedTask = {
    ...validTask,
    id: "550e8400-e29b-41d4-a716-446655440000",
    createdAt: "2026-12-08T12:00:00Z",
    updatedAt: "2026-12-08T12:00:00Z",
  };

  it("accepts a persisted task with API-generated metadata", () => {
    expect(taskSchema.parse(savedTask)).toEqual(savedTask);
  });

  it("rejects a task without API-generated metadata", () => {
    expect(taskSchema.safeParse(validTask).success).toBe(false);
  });

  it("rejects an invalid task ID", () => {
    expect(
      taskSchema.safeParse({
        ...savedTask,
        id: "invalid",
      }).success,
    ).toBe(false);
  });
});