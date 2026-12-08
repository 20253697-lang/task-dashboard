import {
  taskListParamsSchema,
  type TaskListParams,
} from "./list-schema";

export function readDashboardParams(
  searchParams: Pick<URLSearchParams, "get">,
): TaskListParams {
  const defaults = taskListParamsSchema.parse({});

  // Recover invalid fields independently. A malformed page number should
  // not discard an otherwise valid search or status filter.
  return {
    search:
      taskListParamsSchema.shape.search.safeParse(
        searchParams.get("search") ?? undefined,
      ).data ?? defaults.search,
    status:
      taskListParamsSchema.shape.status.safeParse(
        searchParams.get("status") ?? undefined,
      ).data ?? defaults.status,
    priority:
      taskListParamsSchema.shape.priority.safeParse(
        searchParams.get("priority") ?? undefined,
      ).data ?? defaults.priority,
    sortBy:
      taskListParamsSchema.shape.sortBy.safeParse(
        searchParams.get("sortBy") ?? undefined,
      ).data ?? defaults.sortBy,
    sortOrder:
      taskListParamsSchema.shape.sortOrder.safeParse(
        searchParams.get("sortOrder") ?? undefined,
      ).data ?? defaults.sortOrder,
    page:
      taskListParamsSchema.shape.page.safeParse(
        searchParams.get("page") ?? undefined,
      ).data ?? defaults.page,
    pageSize:
      taskListParamsSchema.shape.pageSize.safeParse(
        searchParams.get("pageSize") ?? undefined,
      ).data ?? defaults.pageSize,
  };
}

export function updateDashboardParams(
  current: URLSearchParams,
  patch: Partial<TaskListParams>,
): URLSearchParams {
  const next = new URLSearchParams(current);

  for (const [key, value] of Object.entries(patch)) {
    next.set(key, String(value));
  }

  // Changing the result set or its order invalidates the current page.
  const resetsPage = [
    "search",
    "status",
    "priority",
    "sortBy",
    "sortOrder",
    "pageSize",
  ].some((key) => Object.hasOwn(patch, key));

  if (resetsPage) {
    next.set("page", "1");
  }

  return next;
}