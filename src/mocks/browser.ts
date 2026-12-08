import { setupWorker } from "msw/browser";
import { createTaskHandlers } from "./handlers";
import { createTaskStore } from "./task-store";

const worker = setupWorker(
  ...createTaskHandlers(() => createTaskStore(window.localStorage)),
);

let startupPromise: Promise<void> | undefined;

export function startMockApi(): Promise<void> {
  // Share startup across callers, including React Strict Mode remounts.
  // Clear failed attempts so the UI can offer a real retry.
  startupPromise ??= worker
    .start({
      onUnhandledFrame: "bypass",
      serviceWorker: {
        url: "/mockServiceWorker.js",
      },
    })
    .then(() => undefined)
    .catch((error: unknown) => {
      startupPromise = undefined;
      throw error;
    });

  return startupPromise;
}