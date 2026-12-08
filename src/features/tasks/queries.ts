import { queryOptions } from "@tanstack/react-query";
import { taskApi } from "./api";
import { taskListParamsSchema, type TaskListParams } from "./list-schema";

export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (params: TaskListParams) =>
    [...taskKeys.lists(), params] as const,
  detail: (id: string) => [...taskKeys.all, "detail", id] as const,
};

export function taskListOptions(params: TaskListParams) {
  const normalizedParams = taskListParamsSchema.parse(params);

  return queryOptions({
    queryKey: taskKeys.list(normalizedParams),
    queryFn: ({ signal }) => taskApi.list(normalizedParams, signal),
  });
}

export function taskDetailOptions(id: string) {
  return queryOptions({
    queryKey: taskKeys.detail(id),
    queryFn: ({ signal }) => taskApi.get(id, signal),
    enabled: id.length > 0,
  });
}