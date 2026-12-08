// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useDebouncedCallback } from "./use-debounced-callback";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useDebouncedCallback", () => {
  it("waits until the debounce interval has elapsed", () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useDebouncedCallback(callback, 350),
    );

    act(() => result.current.schedule("review"));
    act(() => vi.advanceTimersByTime(349));

    expect(callback).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));

    expect(callback).toHaveBeenCalledWith("review");
  });

  it("executes only the latest scheduled value", () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useDebouncedCallback(callback, 350),
    );

    act(() => result.current.schedule("rev"));
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current.schedule("review"));
    act(() => vi.advanceTimersByTime(350));

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith("review");
  });

  it("cancels pending work explicitly", () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useDebouncedCallback(callback, 350),
    );

    act(() => {
      result.current.schedule("review");
      result.current.cancel();
      vi.advanceTimersByTime(350);
    });

    expect(callback).not.toHaveBeenCalled();
  });

  it("cancels pending work when unmounted", () => {
    const callback = vi.fn();
    const { result, unmount } = renderHook(() =>
      useDebouncedCallback(callback, 350),
    );

    act(() => result.current.schedule("review"));
    unmount();

    act(() => vi.advanceTimersByTime(350));

    expect(callback).not.toHaveBeenCalled();
  });

  it("uses the latest callback for pending work", () => {
    const first = vi.fn<(value: string) => void>();
    const second = vi.fn<(value: string) => void>();

    const { result, rerender } = renderHook(
      ({ callback }: { callback: (value: string) => void }) =>
        useDebouncedCallback(callback, 350),
      { initialProps: { callback: first } },
    );

    act(() => result.current.schedule("review"));
    rerender({ callback: second });
    act(() => vi.advanceTimersByTime(350));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("review");
  });
});