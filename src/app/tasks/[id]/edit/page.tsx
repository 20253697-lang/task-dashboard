import { Suspense } from "react";
import type { Metadata } from "next";
import TaskEditor from "@/features/tasks/task-editor";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Task | Task Dashboard",
};

type EditTaskPageProps = {
  params: Promise<{ id: string }>;
};

async function EditTaskRoute({ params }: EditTaskPageProps) {
  const { id } = await params;

  return <TaskEditor key={id} mode="edit" taskId={id} />;
}

export default function EditTaskPage({ params }: EditTaskPageProps) {
  return (
    <Suspense fallback={<p className="p-6">Loading task editor…</p>}>
      <EditTaskRoute params={params} />
    </Suspense>
  );
}