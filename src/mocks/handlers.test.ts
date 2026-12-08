import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { setupServer } from "msw/node";
import {
  taskFormSchema,
  taskSchema,
  type Task,
} from "@/features/tasks/schema";
import { taskListResponseSchema } from "@/features/tasks/list-schema";
import { createTaskHandlers } from "./handlers";
import { createTaskStore, type TaskStorage } from "./task-store";

const BASE_URL = "http://localhost/api/tasks";

const firstTask: Task = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "Review mobile layouts",
  description: "",
  status: "todo",
  priority: "high",
  dueDate: "2026-12-10",
  assignedUserId: "user-1",
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
};

const secondTask: Task = {
  ...firstTask,
  id: "550e8400-e29b-41d4-a716-446655440002",
  title: "Write API tests",
  status: "done",
  priority: "low",
  dueDate: "2026-12-20",
  createdAt: "2026-12-02T12:00:00Z",
};

let storage: TaskStorage;
let store: ReturnType<typeof createTaskStore>;

const server = setupServer(...createTaskHandlers(() => store));

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

beforeEach(() => {
  const records = new Map<string, string>();

  storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => {
      records.set(key, value);
    },
  };

  store = createTaskStore(storage, () => [firstTask, secondTask]);
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(async () => {
  await server.close();
});

async function fetchList(query = "") {
  const response = await fetch(`${BASE_URL}${query}`);
  expect(response.status).toBe(200);
  return taskListResponseSchema.parse(await response.json());
}

describe("mock task API", () => {
  it("returns paginated tasks and the total count", async () => {
    const result = await fetchList("?pageSize=1&page=2");

    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.items.map((task) => task.id)).toEqual([secondTask.id]);
  });

  it("searches titles without case sensitivity", async () => {
    const result = await fetchList("?search=MOBILE");

    expect(result.items.map((task) => task.id)).toEqual([firstTask.id]);
  });

  it("combines status and priority filters", async () => {
    const result = await fetchList("?status=todo&priority=high");

    expect(result.items.map((task) => task.id)).toEqual([firstTask.id]);
  });

  it("returns an empty result for unmatched filters", async () => {
    const result = await fetchList("?status=done&priority=high");

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.page).toBe(1);
  });

  it.each(["dueDate", "createdAt"])(
    "sorts by %s in descending order",
    async (sortBy) => {
      const result = await fetchList(`?sortBy=${sortBy}&sortOrder=desc`);

      expect(result.items.map((task) => task.id)).toEqual([
        secondTask.id,
        firstTask.id,
      ]);
    },
  );

  it("clamps a page that no longer exists", async () => {
    const result = await fetchList("?page=99&pageSize=1");

    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(1);
  });

  it.each([
    "page=0",
    "page=abc",
    "pageSize=51",
    "status=unknown",
    "sortBy=title",
  ])("rejects invalid query parameters: %s", async (query) => {
    const response = await fetch(`${BASE_URL}?${query}`);

    expect(response.status).toBe(400);
  });

  it("fetches an existing task", async () => {
    const response = await fetch(`${BASE_URL}/${firstTask.id}`);

    expect(response.status).toBe(200);
    expect(taskSchema.parse(await response.json())).toEqual(firstTask);
  });

  it("creates and persists a validated task", async () => {
    const input = taskFormSchema.parse({
      ...firstTask,
      title: "  Create new task  ",
    });

    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    expect(response.status).toBe(201);

    const created = taskSchema.parse(await response.json());

    expect(created.title).toBe("Create new task");
    expect(created.id).not.toBe(firstTask.id);
    expect(store.read()).toContainEqual(created);
  });

  it("returns field errors without persisting invalid input", async () => {
    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...firstTask, title: "" }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      fieldErrors: {
        title: ["Enter a task title."],
      },
    });
    expect(store.read()).toHaveLength(2);
  });

  it("rejects malformed JSON", async () => {
    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{broken",
    });

    expect(response.status).toBe(400);
  });

  it("updates a task while preserving creation metadata", async () => {
    const response = await fetch(`${BASE_URL}/${firstTask.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...firstTask, title: "Updated title" }),
    });

    expect(response.status).toBe(200);

    const updated = taskSchema.parse(await response.json());

    expect(updated.title).toBe("Updated title");
    expect(updated.createdAt).toBe(firstTask.createdAt);
    expect(updated.id).toBe(firstTask.id);
    expect(store.read()).toContainEqual(updated);
  });

  it("deletes a task and returns no response body", async () => {
    const response = await fetch(`${BASE_URL}/${firstTask.id}`, {
      method: "DELETE",
    });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(store.read().map((task) => task.id)).toEqual([secondTask.id]);
  });

  it.each(["GET", "PUT", "DELETE"])(
    "returns 404 for a missing task on %s",
    async (method) => {
      const response = await fetch(
        `${BASE_URL}/550e8400-e29b-41d4-a716-446655440099`,
        { method },
      );

      expect(response.status).toBe(404);
    },
  );

  it("returns a service error when persistence fails", async () => {
    store.read();

    storage.setItem = () => {
      throw new Error("Storage blocked");
    };

    const response = await fetch(`${BASE_URL}/${firstTask.id}`, {
      method: "DELETE",
    });

    expect(response.status).toBe(503);
    expect(store.read()).toHaveLength(2);
  });
});