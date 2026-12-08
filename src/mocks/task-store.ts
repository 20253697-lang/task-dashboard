import { z } from "zod";
import {
  taskSchema,
  TASK_PRIORITIES,
  TASK_STATUSES,
  USERS,
  type Task,
} from "@/features/tasks/schema";

export const TASK_STORAGE_KEY = "task-dashboard:tasks:v1";

const storedTasksSchema = z.array(taskSchema);

// Only depend on the storage operations we use. Tests can supply an
// in-memory implementation without requiring a browser.
export type TaskStorage = Pick<Storage, "getItem" | "setItem">;

export class TaskStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TaskStoreError";
  }
}

const SEED_TITLES = [
  "Review dashboard requirements",
  "Design the task list layout",
  "Implement title search",
  "Add status filters",
  "Add priority filters",
  "Build pagination controls",
  "Create the task form",
  "Implement task editing",
  "Add delete confirmation",
  "Review keyboard accessibility",
  "Test mobile layouts",
  "Handle API failures",
] as const;

export function createSeedTasks(now = new Date()): Task[] {
  const timestamp = now.toISOString();

  return SEED_TITLES.map((title, index) => {
    const dueDate = new Date(now);
    dueDate.setUTCDate(dueDate.getUTCDate() + index - 3);

    return {
      id: crypto.randomUUID(),
      title,
      description: `Complete and verify: ${title.toLowerCase()}.`,
      status: TASK_STATUSES[index % TASK_STATUSES.length],
      priority: TASK_PRIORITIES[index % TASK_PRIORITIES.length],
      assignedUserId: USERS[index % USERS.length].id,
      dueDate: dueDate.toISOString().slice(0, 10),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

export function createTaskStore(
  storage: TaskStorage,
  seed: () => Task[] = createSeedTasks,
) {
  function write(tasks: Task[]): void {
    const validatedTasks = storedTasksSchema.parse(tasks);

    try {
      storage.setItem(TASK_STORAGE_KEY, JSON.stringify(validatedTasks));
    } catch {
      // A failed write must remain visible. Reporting success here would
      // make tasks disappear on refresh without any warning.
      throw new TaskStoreError(
        "Tasks could not be saved. Check that browser storage is available.",
      );
    }
  }

  function read(): Task[] {
    let raw: string | null;

    try {
      raw = storage.getItem(TASK_STORAGE_KEY);
    } catch {
      throw new TaskStoreError(
        "Tasks could not be loaded. Check that browser storage is available.",
      );
    }

    // An empty saved array means the user deleted all tasks. Seed only
    // when the storage key is absent, not when there are no records.
    if (raw === null) {
      const tasks = storedTasksSchema.parse(seed());
      write(tasks);
      return tasks;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new TaskStoreError(
        "Saved task data is damaged. Reset the demo data to continue.",
      );
    }

    const result = storedTasksSchema.safeParse(parsed);

    if (!result.success) {
      // Do not silently overwrite corrupted data with seed records.
      throw new TaskStoreError(
        "Saved task data has an invalid format. Reset the demo data to continue.",
      );
    }

    return result.data;
  }

  function reset(): Task[] {
    const tasks = storedTasksSchema.parse(seed());
    write(tasks);
    return tasks;
  }

  return { read, write, reset };
}