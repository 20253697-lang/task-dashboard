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
import { ApiError } from "../api";
import type { TaskFormValues } from "../schema";
import { TaskForm } from "./task-form";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const values: TaskFormValues = {
  title: "Review dashboard",
  description: "Check mobile layouts.",
  status: "todo",
  priority: "medium",
  dueDate: "2026-12-15",
  assignedUserId: "user-1",
};

describe("task form", () => {
  it("renders supplied values for editing", () => {
    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/^Title/)).toHaveValue(values.title);
    expect(screen.getByLabelText("Description")).toHaveValue(
      values.description,
    );
    expect(screen.getByLabelText(/^Due date/)).toHaveValue(values.dueDate);
  });

  it("shows required-field errors and focuses the title", async () => {
    const onSubmit = vi.fn();

    render(
      <TaskForm
        defaultValues={{
          ...values,
          title: "",
          dueDate: "",
        }}
        submitLabel="Create task"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Create task" }));

    expect(await screen.findByText("Enter a task title.")).toBeVisible();
    expect(screen.getByText("Enter a valid due date.")).toBeVisible();

    await waitFor(() => {
      expect(screen.getByLabelText(/^Title/)).toHaveFocus();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits normalized values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: "  Updated title  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        ...values,
        title: "Updated title",
      });
    });
  });
  it("uses unique control IDs when multiple forms remain mounted", () => {
  const { container } = render(
    <>
      <div hidden>
        <TaskForm
          defaultValues={values}
          submitLabel="Create task"
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
        />
      </div>

      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />
    </>,
  );

  const titleLabels = Array.from(
    container.querySelectorAll<HTMLLabelElement>("label"),
  ).filter((label) => label.textContent?.trim().startsWith("Title"));

  expect(titleLabels).toHaveLength(2);
  expect(titleLabels[0].htmlFor).not.toBe(titleLabels[1].htmlFor);

  for (const label of titleLabels) {
    expect(label.control).not.toBeNull();
    expect(label.control?.closest("form")).toBe(label.closest("form"));
  }
});

  it("reports oversized input instead of silently truncating it", async () => {
    const onSubmit = vi.fn();

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    const longTitle = "x".repeat(121);

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: longTitle },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("Title must be 120 characters or fewer."),
    ).toBeVisible();
    expect(screen.getByLabelText(/^Title/)).toHaveValue(longTitle);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("preserves input and focuses the first server-invalid field", async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError("Check the submitted values.", 400, {
        title: ["Already exists"],
      }),
    );

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: "My edited title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Already exists")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Check the submitted values.",
    );
    expect(screen.getByLabelText(/^Title/)).toHaveValue("My edited title");

    await waitFor(() => {
      expect(screen.getByLabelText(/^Title/)).toBeEnabled();
      expect(screen.getByLabelText(/^Title/)).toHaveFocus();
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeEnabled();
    });
  });

  it("focuses the error summary after a network failure", async () => {
    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn().mockRejectedValue(
          new TypeError("Unable to connect. Please try again."),
        )}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent(
      "Unable to connect. Please try again.",
    );

    await waitFor(() => {
      expect(alert).toHaveFocus();
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeEnabled();
    });

    expect(screen.getByLabelText(/^Title/)).toHaveValue(values.title);
  });

  it("handles unknown server fields through the error summary", async () => {
    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn().mockRejectedValue(
          new ApiError("Unable to save this task.", 400, {
            unknownField: ["Invalid value"],
          }),
        )}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Unable to save this task.");

    await waitFor(() => {
      expect(alert).toHaveFocus();
    });
  });

  it("disables submission and cancellation while saving", async () => {
    let finish: (() => void) | undefined;

    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByRole("button", { name: "Saving…" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    await act(async () => {
      finish?.();
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeEnabled();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("cancels an unchanged form without confirmation", () => {
    const onCancel = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(confirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("keeps edited values when discarding changes is declined", () => {
    const onCancel = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: "Unsaved title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(confirm).toHaveBeenCalledWith(
      "Discard your unsaved task changes?",
    );
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Title/)).toHaveValue("Unsaved title");
  });

  it("cancels an edited form when discarding changes is confirmed", () => {
    const onCancel = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <TaskForm
        defaultValues={values}
        submitLabel="Save changes"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: "Unsaved title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});