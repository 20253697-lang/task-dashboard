import TaskListPreview from "@/features/tasks/task-list-preview";

// This demo waits for a browser-only mock API before rendering task content.
// It does not promise a server-rendered, instant task view.
export const instant = false;

export default function HomePage() {
  return <TaskListPreview />;
}