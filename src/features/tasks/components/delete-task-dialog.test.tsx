// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { taskApi } from "../api";
import type { Task } from "../schema";
import { DeleteTaskDialog } from "./delete-task-dialog";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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

function renderDialog(onClose = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

  function Harness() {
    const [selectedTask, setSelectedTask] = useState<Task | null>(task);
    const headingRef = useRef<HTMLHeadingElement>(null);

    return (
      <>
        <h1 ref={headingRef} tabIndex={-1}>
          Dashboard
        </h1>

        <DeleteTaskDialog
          task={selectedTask}
          onClose={() => {
            onClose();
            setSelectedTask(null);
          }}
          finalFocus={() => headingRef.current}
        />
      </>
    );
  }

  render(
    <QueryClientProvider client={queryClient}>
      <Harness />
    </QueryClientProvider>,
  );

  return { onClose, queryClient };
}
describe("delete task dialog", () => {
  it("identifies the task and initially focuses Cancel", async () => {
    renderDialog();

    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Review dashboard",
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    });
  });

  it("cancels without sending a delete request", async () => {
    const user = userEvent.setup();
    const deletion = vi.spyOn(taskApi, "delete").mockResolvedValue(undefined);
    const { onClose } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );

    expect(deletion).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("deletes the selected task and closes after success", async () => {
    const user = userEvent.setup();
    const deletion = vi.spyOn(taskApi, "delete").mockResolvedValue(undefined);
    const { onClose } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Delete task" }),
    );

    await waitFor(() => {
      expect(deletion).toHaveBeenCalledWith(task.id);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("keeps the dialog open after a failure and allows retry", async () => {
    const user = userEvent.setup();

    const deletion = vi
      .spyOn(taskApi, "delete")
      .mockRejectedValueOnce(new Error("Tasks could not be saved."))
      .mockResolvedValueOnce(undefined);

    const { onClose } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Delete task" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tasks could not be saved.",
    );
    expect(onClose).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Delete task" }),
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    expect(deletion).toHaveBeenCalledTimes(2);
  });

  it("disables actions and blocks Escape while deletion is pending", async () => {
    const user = userEvent.setup();
    let finish: (() => void) | undefined;

    vi.spyOn(taskApi, "delete").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );

    const { onClose } = renderDialog();

    await user.click(
      await screen.findByRole("button", { name: "Delete task" }),
    );

    expect(
      await screen.findByRole("button", { name: "Deleting…" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    await user.keyboard("{Escape}");

    expect(onClose).not.toHaveBeenCalled();

    await act(async () => {
      finish?.();
    });

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});