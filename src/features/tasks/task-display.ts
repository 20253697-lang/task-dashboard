import { USERS, type Task } from "./schema";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const userNames = new Map<string, string>(
  USERS.map((user) => [user.id, user.name]),
);

export function getAssigneeName(id: string): string {
  return userNames.get(id) ?? "Unknown user";
}

export function toLocalDateString(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatDueDate(value: string): string {
  const match = DATE_ONLY.exec(value);

  if (!match) {
    return value;
  }

  const [year, month, day] = match.slice(1).map(Number);

  // Interpret deadlines as local calendar dates, not UTC timestamps.
  // Noon avoids ordinary daylight-saving transitions around midnight.
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);

  // Date setters normalize invalid values. Reject rollovers instead of
  // displaying a different deadline from the one supplied.
  if (
    !Number.isFinite(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return value;
  }

  return dateFormatter.format(date);
}

export function isTaskOverdue(
  task: Pick<Task, "dueDate" | "status">,
  today: string,
): boolean {
  // Valid ISO date-only strings sort chronologically. Tasks due today
  // are not overdue, and completed tasks never receive an overdue label.
  return task.status !== "done" && task.dueDate < today;
}