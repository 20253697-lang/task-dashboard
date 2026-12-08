import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  ApiResponseError,
  createTaskApi,
} from "./api";
import { taskListParamsSchema } from "./list-schema";
import type { Task } from "./schema";

const task: Task = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "Review dashboard",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
  createdAt: "2026-12-08T12:00:00Z",
  updatedAt: "2026-12-08T12:00:00Z",
};

function createClient(response: Response) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
  const api = createTaskApi({ fetcher });

  return { api, fetcher };
}

describe("task API client", () => {
  it("encodes search parameters and validates list responses", async () => {
    const { api, fetcher } = createClient(
      Response.json({
        items: [task],
        total: 1,
        page: 1,
        pageSize: 8,
      }),
    );

    const result = await api.list(
      taskListParamsSchema.parse({ search: "Review & verify" }),
    );

    expect(result.items).toEqual([task]);

    const [url] = fetcher.mock.calls[0];
    const parsedUrl = new URL(String(url), "http://localhost");

    expect(parsedUrl.searchParams.get("search")).toBe("Review & verify");
    expect(parsedUrl.searchParams.get("page")).toBe("1");
  });

  it("forwards cancellation signals", async () => {
    const { api, fetcher } = createClient(Response.json(task));
    const controller = new AbortController();

    await api.get(task.id, controller.signal);

    expect(fetcher).toHaveBeenCalledWith(
      `/api/tasks/${task.id}`,
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  it("normalizes form values before creating a task", async () => {
    const { api, fetcher } = createClient(Response.json(task, { status: 201 }));

    await api.create({
      ...task,
      title: "  Review dashboard  ",
    });

    const [, options] = fetcher.mock.calls[0];

    expect(options?.method).toBe("POST");
    expect(JSON.parse(String(options?.body))).toEqual({
      title: "Review dashboard",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: "2026-12-15",
      assignedUserId: "user-1",
    });
  });

  it("handles an empty successful delete response", async () => {
    const { api } = createClient(new Response(null, { status: 204 }));

    await expect(api.delete(task.id)).resolves.toBeUndefined();
  });

  it("preserves field-level API errors", async () => {
    const { api } = createClient(
      Response.json(
        {
          message: "Check the submitted values.",
          fieldErrors: { title: ["This title is unavailable."] },
        },
        { status: 400 },
      ),
    );

    await expect(api.create(task)).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      fieldErrors: {
        title: ["This title is unavailable."],
      },
    });
  });

  it("provides a fallback for non-JSON error responses", async () => {
    const { api } = createClient(
      new Response("Service unavailable", { status: 503 }),
    );

    await expect(api.get(task.id)).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects malformed successful responses", async () => {
    const { api } = createClient(
      Response.json({ id: task.id, title: "Incomplete task" }),
    );

    await expect(api.get(task.id)).rejects.toBeInstanceOf(ApiResponseError);
  });

  it("rejects successful responses containing invalid JSON", async () => {
    const { api } = createClient(new Response("{broken", { status: 200 }));

    await expect(api.get(task.id)).rejects.toBeInstanceOf(ApiResponseError);
  });

  it("preserves network failures", async () => {
    const error = new TypeError("Failed to fetch");
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(error);
    const api = createTaskApi({ fetcher });

    await expect(api.get(task.id)).rejects.toBe(error);
  });

  it("preserves cancellation failures", async () => {
    const error = new DOMException("Request aborted", "AbortError");
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(error);
    const api = createTaskApi({ fetcher });

    await expect(api.get(task.id)).rejects.toBe(error);
  });
});