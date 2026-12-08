// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ApiError, taskApi } from "./api";
import { taskKeys } from "./queries";
import type { Task } from "./schema";
import { EditTask } from "./task-editor";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: navigation.replace,
  }),
  useSearchParams: () =>
    new URLSearchParams(
      "returnTo=%2F%3Fstatus%3Dtodo%26page%3D2",
    ),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
  },
}));

const clients: QueryClient[] = [];

afterEach(() => {
  cleanup();

  for (const client of clients) {
    client.clear();
  }

  clients.length = 0;
  navigation.replace.mockReset();
  vi.restoreAllMocks();
});

const task: Task = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  title: "Review dashboard",
  description: "Check mobile layouts.",
  status: "todo",
  priority: "medium",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
  createdAt: "2026-12-08T12:00:00Z",
  updatedAt: "2026-12-08T12:00:00Z",
};

function renderEditor() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

  clients.push(client);

  render(
    <QueryClientProvider client={client}>
      <EditTask taskId={task.id} />
    </QueryClientProvider>,
  );

  return client;
}

describe("task editor regressions", () => {
  it("preserves edited values after a failed background refetch", async () => {
    const getTask = vi.spyOn(taskApi, "get").mockResolvedValue(task);
    const client = renderEditor();

    const title = await screen.findByLabelText(/^Title/);

    fireEvent.change(title, {
      target: { value: "Unsaved edited title" },
    });

    getTask.mockRejectedValue(new Error("Refresh failed"));

    await act(async () => {
      await client.refetchQueries({
        queryKey: taskKeys.detail(task.id),
        exact: true,
      });
    });

    expect(
      await screen.findByText(
        /The latest task details could not be refreshed/,
      ),
    ).toBeVisible();

    expect(screen.getByLabelText(/^Title/)).toHaveValue(
      "Unsaved edited title",
    );
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("heading", { name: "Unable to load task" }),
    ).not.toBeInTheDocument();
  });

  it("shows a missing-task state when the initial request returns 404", async () => {
    vi.spyOn(taskApi, "get").mockRejectedValue(
      new ApiError("This task no longer exists.", 404),
    );

    renderEditor();

    expect(
      await screen.findByRole("heading", { name: "Task not found" }),
    ).toBeVisible();

    expect(screen.queryByLabelText(/^Title/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Back to dashboard" }),
    ).toBeVisible();
  });

  it("saves edits, updates the detail cache, and restores dashboard context", async () => {
    vi.spyOn(taskApi, "get").mockResolvedValue(task);

    const updatedTask: Task = {
      ...task,
      title: "Updated dashboard task",
      updatedAt: "2026-12-09T12:00:00Z",
    };

    const updateTask = vi
      .spyOn(taskApi, "update")
      .mockResolvedValue(updatedTask);

    const client = renderEditor();

    fireEvent.change(await screen.findByLabelText(/^Title/), {
      target: { value: updatedTask.title },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Save changes" }),
    );

    await waitFor(() => {
      expect(updateTask).toHaveBeenCalledWith(
        task.id,
        expect.objectContaining({
          title: updatedTask.title,
        }),
      );

      expect(navigation.replace).toHaveBeenCalledWith(
        "/?status=todo&page=2",
        { scroll: false },
      );
    });

    expect(client.getQueryData(taskKeys.detail(task.id))).toEqual(
      updatedTask,
    );
  });
});