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

type TaskQueryBehavior = {
  refetchOnWindowFocus?: boolean;
  refetchOnReconnect?: boolean;
};

export function useTasks(params: TaskListParams) {
  return useQuery({
    ...taskListOptions(params),
    placeholderData: keepPreviousData,
  });
}

export function useTask(
  id: string,
  behavior: TaskQueryBehavior = {},
) {
  return useQuery({
    ...taskDetailOptions(id),
    ...behavior,
  });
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
      // Use the API response, including normalized values and timestamps,
      // as the authoritative detail record.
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