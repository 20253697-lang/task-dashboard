import { http, HttpResponse } from "msw/http";
import { z } from "zod";
import { taskFormSchema } from "@/features/tasks/schema";
import { taskListParamsSchema } from "@/features/tasks/list-schema";
import { TaskStoreError, type createTaskStore } from "./task-store";

type TaskStore = ReturnType<typeof createTaskStore>;

function errorResponse(status: number, message: string) {
  return HttpResponse.json({ message }, { status });
}

function validationResponse(error: z.ZodError) {
  return HttpResponse.json(
    {
      message: "Check the submitted values and try again.",
      fieldErrors: z.flattenError(error).fieldErrors,
    },
    { status: 400 },
  );
}

function handleFailure(error: unknown) {
  if (error instanceof z.ZodError) {
    return validationResponse(error);
  }

  if (error instanceof SyntaxError) {
    return errorResponse(400, "Request body must contain valid JSON.");
  }

  if (error instanceof TaskStoreError) {
    return errorResponse(503, error.message);
  }

  // Unexpected details belong in the console, not in user-facing messages.
  console.error("[mock task API]", error);
  return errorResponse(500, "Something went wrong. Please try again.");
}

export function createTaskHandlers(getStore: () => TaskStore) {
  return [
    http.get("*/api/tasks", ({ request }) => {
      try {
        const url = new URL(request.url);
        const query = taskListParamsSchema.parse(
          Object.fromEntries(url.searchParams),
        );

        const search = query.search.toLowerCase();

        const filtered = getStore().read().filter((task) => {
          return (
            task.title.toLowerCase().includes(search) &&
            (query.status === "all" || task.status === query.status) &&
            (query.priority === "all" || task.priority === query.priority)
          );
        });

        const direction = query.sortOrder === "asc" ? 1 : -1;

        filtered.sort((a, b) => {
          const comparison = a[query.sortBy].localeCompare(b[query.sortBy]);

          // Break ties by ID so equal deadlines do not shuffle between pages.
          return comparison * direction || a.id.localeCompare(b.id);
        });

        // Clamp stale page numbers after deletion or changes to the dataset.
        const lastPage = Math.max(
          1,
          Math.ceil(filtered.length / query.pageSize),
        );
        const page = Math.min(query.page, lastPage);
        const offset = (page - 1) * query.pageSize;

        return HttpResponse.json({
          items: filtered.slice(offset, offset + query.pageSize),
          total: filtered.length,
          page,
          pageSize: query.pageSize,
        });
      } catch (error) {
        return handleFailure(error);
      }
    }),

    http.get("*/api/tasks/:id", ({ params }) => {
      try {
        const task = getStore().read().find((task) => task.id === params.id);

        return task
          ? HttpResponse.json(task)
          : errorResponse(404, "This task no longer exists.");
      } catch (error) {
        return handleFailure(error);
      }
    }),

    http.post("*/api/tasks", async ({ request }) => {
      try {
        const input = taskFormSchema.parse(await request.json());
        const store = getStore();
        const tasks = store.read();
        const timestamp = new Date().toISOString();

        const task = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: timestamp,
          updatedAt: timestamp,
        };

        store.write([...tasks, task]);

        return HttpResponse.json(task, { status: 201 });
      } catch (error) {
        return handleFailure(error);
      }
    }),

    http.put("*/api/tasks/:id", async ({ request, params }) => {
      try {
        const store = getStore();
        const tasks = store.read();
        const existing = tasks.find((task) => task.id === params.id);

        if (!existing) {
          return errorResponse(404, "This task no longer exists.");
        }

        const input = taskFormSchema.parse(await request.json());

        const updated = {
          ...existing,
          ...input,
          updatedAt: new Date().toISOString(),
        };

        store.write(
          tasks.map((task) => (task.id === existing.id ? updated : task)),
        );

        return HttpResponse.json(updated);
      } catch (error) {
        return handleFailure(error);
      }
    }),

    http.delete("*/api/tasks/:id", ({ params }) => {
      try {
        const store = getStore();
        const tasks = store.read();

        if (!tasks.some((task) => task.id === params.id)) {
          return errorResponse(404, "This task no longer exists.");
        }

        store.write(tasks.filter((task) => task.id !== params.id));

        return new HttpResponse(null, { status: 204 });
      } catch (error) {
        return handleFailure(error);
      }
    }),
  ];
}