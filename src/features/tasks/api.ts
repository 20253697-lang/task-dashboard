import { z } from "zod";
import {
  taskFormSchema,
  taskSchema,
  type TaskFormValues,
} from "./schema";
import {
  taskListParamsSchema,
  taskListResponseSchema,
  type TaskListParams,
} from "./list-schema";

const apiErrorSchema = z.object({
  message: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class ApiResponseError extends Error {
  constructor() {
    super("The server returned an unexpected response. Please try again.");
    this.name = "ApiResponseError";
  }
}

type ClientOptions = {
  baseUrl?: string;
  fetcher?: typeof fetch;
};

export function createTaskApi({
  baseUrl = "/api/tasks",
  fetcher = fetch,
}: ClientOptions = {}) {
  async function request(
    path: string,
    options: RequestInit = {},
  ): Promise<unknown> {
    const response = await fetcher(`${baseUrl}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    if (!response.ok) {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        // Some servers return HTML or an empty body for infrastructure errors.
        body = undefined;
      }

      const result = apiErrorSchema.safeParse(body);

      throw new ApiError(
        result.success
          ? result.data.message
          : `Request failed (${response.status}). Please try again.`,
        response.status,
        result.success ? result.data.fieldErrors : undefined,
      );
    }

    // A successful DELETE has no JSON body to parse.
    if (response.status === 204) {
      return undefined;
    }

    try {
      return await response.json();
    } catch {
      throw new ApiResponseError();
    }
  }

  function parseResponse<T>(schema: z.ZodType<T>, body: unknown): T {
    const result = schema.safeParse(body);

    if (!result.success) {
      throw new ApiResponseError();
    }

    return result.data;
  }

  return {
    async list(params: TaskListParams, signal?: AbortSignal) {
      const validated = taskListParamsSchema.parse(params);

      const query = new URLSearchParams(
        Object.entries(validated).map(([key, value]) => [
          key,
          String(value),
        ]),
      );

      const body = await request(`?${query}`, { signal });
      return parseResponse(taskListResponseSchema, body);
    },

    async get(id: string, signal?: AbortSignal) {
      const body = await request(`/${encodeURIComponent(id)}`, { signal });
      return parseResponse(taskSchema, body);
    },

    async create(values: TaskFormValues, signal?: AbortSignal) {
      const input = taskFormSchema.parse(values);

      const body = await request("", {
        method: "POST",
        body: JSON.stringify(input),
        signal,
      });

      return parseResponse(taskSchema, body);
    },

    async update(
      id: string,
      values: TaskFormValues,
      signal?: AbortSignal,
    ) {
      const input = taskFormSchema.parse(values);

      const body = await request(`/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(input),
        signal,
      });

      return parseResponse(taskSchema, body);
    },

    async delete(id: string, signal?: AbortSignal): Promise<void> {
      await request(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
        signal,
      });
    },
  };
}

export const taskApi = createTaskApi();