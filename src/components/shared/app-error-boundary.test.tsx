// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppErrorBoundary } from "./app-error-boundary";

beforeEach(() => {
  // These tests deliberately throw rendering errors. Spy on the expected
  // diagnostic rather than allowing it to obscure test output.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("application error boundary", () => {
  it("renders healthy children normally", () => {
    render(
      <AppErrorBoundary>
        <p>Dashboard content</p>
      </AppErrorBoundary>,
    );

    expect(screen.getByText("Dashboard content")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a safe fallback and logs rendering failures", async () => {
    function Broken(): never {
      throw new Error("Internal diagnostic details");
    }

    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>,
    );

    const heading = screen.getByRole("heading", {
      name: "Something went wrong",
    });

    expect(heading).toBeVisible();
    expect(screen.getByRole("alert")).toBeVisible();
    expect(
      screen.queryByText("Internal diagnostic details"),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(heading).toHaveFocus();
    });

    expect(console.error).toHaveBeenCalledWith(
      "[dashboard rendering error]",
      expect.any(Error),
      expect.objectContaining({
        componentStack: expect.any(String),
      }),
    );
  });

  it("remounts the subtree when retry succeeds", async () => {
    const user = userEvent.setup();
    let shouldThrow = true;

    function Recoverable() {
      if (shouldThrow) {
        throw new Error("Temporary rendering failure");
      }

      return <p>Recovered dashboard</p>;
    }

    render(
      <AppErrorBoundary>
        <Recoverable />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeVisible();

    shouldThrow = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Recovered dashboard")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps recovery available when retry encounters the same error", async () => {
    const user = userEvent.setup();

    function Broken(): never {
      throw new Error("Persistent rendering failure");
    }

    render(
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>,
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByRole("alert")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeEnabled();
  });
});