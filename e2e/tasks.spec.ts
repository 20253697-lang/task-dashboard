import { expect, test } from "@playwright/test";

test("search, filters, sorting, and browser history stay synchronized", async ({
  page,
}) => {
  await page.goto("/?page=2");

  await expect(
    page.getByRole("heading", { name: "Task dashboard", exact: true }),
  ).toBeVisible();

  await expect(page.getByText("Page 2 of 2", { exact: true })).toBeVisible();

  await page.getByLabel("Search by title").fill("Review");

  await expect(
    page.getByText("2 tasks matching your filters", { exact: true }),
  ).toBeVisible();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("page"))
    .toBe("1");

  await page.locator("#task-priority").click();
  await page.getByRole("option", { name: "Low", exact: true }).click();

  await page.locator("#task-status").click();
  await page.getByRole("option", { name: "To do", exact: true }).click();

  await page.locator("#task-sort").click();
  await page
    .getByRole("option", { name: "Created: newest first", exact: true })
    .click();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("sortBy"))
    .toBe("createdAt");

  await page.goBack();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("sortBy"))
    .toBeNull();

  await expect(page.locator("#task-priority")).toContainText("Low");
  await expect(page.locator("#task-status")).toContainText("To do");

  await page.getByLabel("Search by title").fill("No task matches this");

  await expect(
    page.getByRole("heading", { name: "No matching tasks" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Clear filters" }).click();

  await expect(page.getByLabel("Search by title")).toHaveValue("");
  await expect(page.getByText("12 tasks", { exact: true })).toBeVisible();
});

test("create and edit persist changes and restore the original search", async ({
  page,
}) => {
  await page.goto("/?search=Assessment");

  await expect(
    page.getByRole("heading", { name: "No matching tasks" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "New task" }).click();

  await expect(
    page.getByRole("heading", { name: "Create task", exact: true }),
  ).toBeVisible();

  const title = page.getByRole("textbox", { name: /^Title/ });

  await title.fill("Assessment task");

  await page
    .getByRole("textbox", { name: /^Description/ })
    .fill("Verify the complete CRUD flow.");

  await page
    .getByRole("main")
    .getByLabel(/^Due date/)
    .fill("2026-12-20");

  await page
    .getByRole("combobox", { name: /^Assigned user/ })
    .click();

  await page
    .getByRole("option", { name: "Alex Morgan", exact: true })
    .click();

  await page.getByRole("button", { name: "Create task" }).click();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("search"))
    .toBe("Assessment");

  await expect(
    page.getByRole("heading", { name: "Assessment task", exact: true }),
  ).toBeVisible();

  await page
    .getByRole("link", { name: "Edit Assessment task", exact: true })
    .click();

  await expect(
    page.getByRole("heading", { name: "Edit task", exact: true }),
  ).toBeVisible();

  await expect(title).toBeVisible();
  await expect(title).toBeEditable();
  await expect(title).toHaveValue("Assessment task");

  await title.fill("Assessment task revised");
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Assessment task revised",
      exact: true,
    }),
  ).toBeVisible();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("search"))
    .toBe("Assessment");

  await page.reload();

  await expect(
    page.getByRole("heading", {
      name: "Assessment task revised",
      exact: true,
    }),
  ).toBeVisible();
});

test("deleting the final task on a page corrects pagination and persists", async ({
  page,
}) => {
  await page.goto("/?pageSize=1&page=99");

  await expect(
    page.getByText("Page 12 of 12", { exact: true }),
  ).toBeVisible();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("page"))
    .toBe("12");

  await page
    .getByRole("button", { name: "Delete Handle API failures", exact: true })
    .click();

  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete task", exact: true })
    .click();

  await expect(page.getByText("11 tasks", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Page 11 of 11", { exact: true }),
  ).toBeVisible();

  await expect
    .poll(() => new URL(page.url()).searchParams.get("page"))
    .toBe("11");

  await expect(
    page.getByRole("heading", { name: "Task dashboard", exact: true }),
  ).toBeFocused();

  await page.reload();

  await expect(page.getByText("11 tasks", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Page 11 of 11", { exact: true }),
  ).toBeVisible();
});

test("unsafe return destinations fall back to the dashboard", async ({
  page,
}) => {
  await page.goto("/tasks/new?returnTo=https%3A%2F%2Fexample.com");

  const applicationOrigin = new URL(page.url()).origin;

  await expect(
    page.getByRole("heading", { name: "Create task", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  await expect(page).toHaveURL(`${applicationOrigin}/`);

  await expect(
    page.getByRole("heading", { name: "Task dashboard", exact: true }),
  ).toBeVisible();
});

test("the dashboard fits a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.getByText("12 tasks", { exact: true })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );

  expect(hasHorizontalOverflow).toBe(false);

  await page.getByRole("button", { name: "Next", exact: true }).click();

  await expect(page.getByText("Page 2 of 2", { exact: true })).toBeVisible();
});