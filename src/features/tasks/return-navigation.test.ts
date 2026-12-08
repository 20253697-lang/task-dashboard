import { describe, expect, it } from "vitest";
import { getDashboardReturnTo } from "./return-navigation";

describe("dashboard return navigation", () => {
  it("preserves dashboard filters and pagination", () => {
    const destination =
      "/?search=review&status=todo&priority=high&page=2";

    expect(getDashboardReturnTo(destination)).toBe(destination);
  });

  it("accepts the dashboard without query parameters", () => {
    expect(getDashboardReturnTo("/")).toBe("/");
  });

  it("removes fragments from dashboard destinations", () => {
    expect(getDashboardReturnTo("/?page=2#tasks")).toBe("/?page=2");
  });

  it.each([
    null,
    undefined,
    "",
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "javascript:alert(1)",
    "/tasks/new",
    "/tasks/123/edit",
    "page=2",
  ])("falls back safely for unsupported destinations: %s", (value) => {
    expect(getDashboardReturnTo(value)).toBe("/");
  });
});