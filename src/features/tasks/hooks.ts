"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { taskApi } from "./api";
import type { TaskListParams } from "./list-schema";
import {
  taskDetailOptions,
  taskKeys,
  taskListOptions,
} from "./queries";
import type { TaskFormValues } from "./schema";

export function useTasks(params: TaskListParams) {
  return useQuery({
    ...taskListOptions(params),

    // Keep the previous page visible during navigation. The dashboard must
    // mark it as updating and avoid treating placeholder data as current.
    placeholderData: keepPreviousData,
  });
}

export function useTask(id: string) {
  return useQuery(taskDetailOptions(id));
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: TaskFormValues) => taskApi.create(values),
    onSuccess: async (task) => {
      queryClient.setQueryData(taskKeys.detail(task.id), task);

      await queryClient.invalidateQueries({
        queryKey: taskKeys.lists(),
      });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: TaskFormValues;
    }) => taskApi.update(id, values),

    onSuccess: async (task) => {
      // The API response is authoritative, including normalized values
      // and the updated timestamp.
      queryClient.setQueryData(taskKeys.detail(task.id), task);

      await queryClient.invalidateQueries({
        queryKey: taskKeys.lists(),
      });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => taskApi.delete(id),

    onSuccess: async (_result, id) => {
      await queryClient.cancelQueries({
        queryKey: taskKeys.detail(id),
        exact: true,
      });

      queryClient.removeQueries({
        queryKey: taskKeys.detail(id),
        exact: true,
      });

      await queryClient.invalidateQueries({
        queryKey: taskKeys.lists(),
      });
    },
  });
}