import { Suspense } from "react";
import type { Metadata } from "next";
import TaskEditor from "@/features/tasks/task-editor";

export const instant = false;

export const metadata: Metadata = {
  title: "Create Task | Task Dashboard",
};

export default function NewTaskPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading task editor…</p>}>
      <TaskEditor mode="create" />
    </Suspense>
  );
}