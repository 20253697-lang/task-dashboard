import { describe, expect, it } from "vitest";
import {
  formatDueDate,
  getAssigneeName,
  isTaskOverdue,
  toLocalDateString,
} from "./task-display";

describe("task date display", () => {
  it("formats a deadline without changing its calendar day", () => {
    expect(formatDueDate("2026-12-08")).toBe("Dec 8, 2026");
  });

  it("formats a valid leap-day deadline", () => {
    expect(formatDueDate("2028-02-29")).toBe("Feb 29, 2028");
  });

  it("builds a padded local calendar date", () => {
    const date = new Date(2026, 0, 5, 23, 30);

    expect(toLocalDateString(date)).toBe("2026-01-05");
  });

  it.each([
    "garbage",
    "",
    "2026-02-31",
    "2026-02-29",
    "2026-13-08",
    "2026-00-08",
    "2026-12-00",
    "2026-12-32",
    "2026-12-08T00:00:00Z",
  ])("preserves invalid date input: %s", (value) => {
    expect(formatDueDate(value)).toBe(value);
  });

  it("marks an unfinished task from yesterday as overdue", () => {
    expect(
      isTaskOverdue(
        {
          dueDate: "2026-12-07",
          status: "todo",
        },
        "2026-12-08",
      ),
    ).toBe(true);
  });

  it("marks an in-progress task with a past deadline as overdue", () => {
    expect(
      isTaskOverdue(
        {
          dueDate: "2026-12-07",
          status: "in_progress",
        },
        "2026-12-08",
      ),
    ).toBe(true);
  });

  it("does not mark today's deadline as overdue", () => {
    expect(
      isTaskOverdue(
        {
          dueDate: "2026-12-08",
          status: "in_progress",
        },
        "2026-12-08",
      ),
    ).toBe(false);
  });

  it("does not mark a future deadline as overdue", () => {
    expect(
      isTaskOverdue(
        {
          dueDate: "2026-12-09",
          status: "todo",
        },
        "2026-12-08",
      ),
    ).toBe(false);
  });

  it("does not mark completed tasks as overdue", () => {
    expect(
      isTaskOverdue(
        {
          dueDate: "2026-12-07",
          status: "done",
        },
        "2026-12-08",
      ),
    ).toBe(false);
  });
});

describe("assignee display", () => {
  it("resolves a known user", () => {
    expect(getAssigneeName("user-1")).toBe("Alex Morgan");
  });

  it("provides a fallback for an unknown user", () => {
    expect(getAssigneeName("nope")).toBe("Unknown user");
  });
});