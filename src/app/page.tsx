import { Suspense } from "react";
import TaskDashboard from "@/features/tasks/task-dashboard";

export const instant = false;

export default function HomePage() {
  return (
    <Suspense fallback={<p className="p-6">Loading dashboard…</p>}>
      <TaskDashboard />
    </Suspense>
  );
}