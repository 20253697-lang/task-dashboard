// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useThrottledCallback } from "./use-throttled-callback";

beforeEach(() => {
  vi.spyOn(performance, "now").mockReturnValue(0);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useThrottledCallback", () => {
  it("executes the first call immediately", () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useThrottledCallback(callback, 1000),
    );

    act(() => result.current());

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("ignores calls inside the throttle interval", () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useThrottledCallback(callback, 1000),
    );

    act(() => result.current());

    vi.mocked(performance.now).mockReturnValue(999);
    act(() => result.current());

    expect(callback).toHaveBeenCalledTimes(1);

    vi.mocked(performance.now).mockReturnValue(1000);
    act(() => result.current());

    expect(callback).toHaveBeenCalledTimes(2);
  });

  it("forwards arguments from accepted calls", () => {
    const callback = vi.fn<(value: string) => void>();
    const { result } = renderHook(() =>
      useThrottledCallback(callback, 1000),
    );

    act(() => result.current("refresh"));

    expect(callback).toHaveBeenCalledWith("refresh");
  });

  it("uses the latest callback without resetting the throttle window", () => {
    const first = vi.fn();
    const second = vi.fn();

    const { result, rerender } = renderHook(
      ({ callback }: { callback: () => void }) =>
        useThrottledCallback(callback, 1000),
      { initialProps: { callback: first } },
    );

    act(() => result.current());

    rerender({ callback: second });

    vi.mocked(performance.now).mockReturnValue(500);
    act(() => result.current());

    expect(second).not.toHaveBeenCalled();

    vi.mocked(performance.now).mockReturnValue(1000);
    act(() => result.current());

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
});