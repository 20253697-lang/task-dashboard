import type { Metadata } from "next";
import TaskEditor from "@/features/tasks/task-editor";

export const instant = false;

export const metadata: Metadata = {
  title: "Create Task | Task Dashboard",
};

export default function NewTaskPage() {
  return <TaskEditor mode="create" />;
}