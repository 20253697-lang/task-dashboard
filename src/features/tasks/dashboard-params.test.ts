import { describe, expect, it } from "vitest";
import {
  readDashboardParams,
  updateDashboardParams,
} from "./dashboard-params";

describe("dashboard URL parameters", () => {
  it("uses defaults for an empty URL", () => {
    expect(readDashboardParams(new URLSearchParams())).toMatchObject({
      search: "",
      status: "all",
      priority: "all",
      page: 1,
      pageSize: 8,
    });
  });

  it("recovers invalid fields without discarding valid filters", () => {
    const result = readDashboardParams(
      new URLSearchParams("page=invalid&status=done&search=review"),
    );

    expect(result.page).toBe(1);
    expect(result.status).toBe("done");
    expect(result.search).toBe("review");
  });

  it("resets pagination when filters change", () => {
    const result = updateDashboardParams(
      new URLSearchParams("page=3&priority=high"),
      { status: "done" },
    );

    expect(result.get("page")).toBe("1");
    expect(result.get("priority")).toBe("high");
    expect(result.get("status")).toBe("done");
  });

  it("does not reset explicit page navigation", () => {
    const result = updateDashboardParams(
      new URLSearchParams("page=1&status=done"),
      { page: 2 },
    );

    expect(result.get("page")).toBe("2");
    expect(result.get("status")).toBe("done");
  });

  it("preserves unrelated URL parameters", () => {
    const result = updateDashboardParams(
      new URLSearchParams("theme=dark"),
      { search: "Review & verify" },
    );

    expect(result.get("theme")).toBe("dark");
    expect(result.get("search")).toBe("Review & verify");
  });
});