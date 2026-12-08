import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "@/features/tasks/schema";
import {
  createTaskStore,
  TASK_STORAGE_KEY,
  type TaskStorage,
} from "./task-store";

const task: Task = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Review dashboard",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
  createdAt: "2026-12-08T12:00:00Z",
  updatedAt: "2026-12-08T12:00:00Z",
};

describe("task store", () => {
  let records: Map<string, string>;
  let storage: TaskStorage;

  beforeEach(() => {
    // Each test starts with isolated storage, independent of the browser.
    records = new Map();

    storage = {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => {
        records.set(key, value);
      },
    };
  });

  it("seeds missing storage only once", () => {
    const seed = vi.fn(() => [task]);
    const store = createTaskStore(storage, seed);

    expect(store.read()).toEqual([task]);
    expect(store.read()).toEqual([task]);
    expect(seed).toHaveBeenCalledTimes(1);
  });

  it("preserves an intentionally empty task list", () => {
    records.set(TASK_STORAGE_KEY, "[]");

    const seed = vi.fn(() => [task]);
    const store = createTaskStore(storage, seed);

    expect(store.read()).toEqual([]);
    expect(seed).not.toHaveBeenCalled();
  });

  it("persists changes across store instances", () => {
    createTaskStore(storage).write([task]);

    expect(createTaskStore(storage).read()).toEqual([task]);
  });

  it("reports damaged JSON without overwriting it", () => {
    records.set(TASK_STORAGE_KEY, "{broken");

    expect(() => createTaskStore(storage).read()).toThrow(
      "Saved task data is damaged.",
    );

    expect(records.get(TASK_STORAGE_KEY)).toBe("{broken");
  });

  it("rejects stored records with an invalid structure", () => {
    records.set(TASK_STORAGE_KEY, JSON.stringify([{ title: "Incomplete" }]));

    expect(() => createTaskStore(storage).read()).toThrow(
      "Saved task data has an invalid format.",
    );
  });

  it("reports unavailable storage during reads", () => {
    storage.getItem = () => {
      throw new Error("Storage blocked");
    };

    expect(() => createTaskStore(storage).read()).toThrow(
      "Tasks could not be loaded.",
    );
  });

  it("reports failed writes instead of claiming success", () => {
    storage.setItem = () => {
      throw new Error("Storage quota exceeded");
    };

    expect(() => createTaskStore(storage).write([task])).toThrow(
      "Tasks could not be saved.",
    );
  });

  it("explicitly resets damaged storage", () => {
    records.set(TASK_STORAGE_KEY, "{broken");

    const store = createTaskStore(storage, () => [task]);

    expect(store.reset()).toEqual([task]);
    expect(store.read()).toEqual([task]);
  });

  it("does not expose mutable references to saved records", () => {
    const store = createTaskStore(storage, () => [task]);

    const tasks = store.read();
    tasks[0].title = "Changed without saving";

    expect(store.read()[0].title).toBe("Review dashboard");
  });
});