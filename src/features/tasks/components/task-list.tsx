import type { Task } from "../schema";
import { TaskCard } from "./task-card";

type TaskListProps = {
  tasks: Task[];
  today: string;
  updating: boolean;
  returnTo: string;
  onDelete: (task: Task, trigger: HTMLButtonElement) => void;
};

export function TaskList({
  tasks,
  today,
  updating,
  returnTo,
  onDelete,
}: TaskListProps) {
  return (
    <ul
      className={`grid gap-4 transition-opacity motion-reduce:transition-none md:grid-cols-2 ${
        updating ? "opacity-60" : "opacity-100"
      }`}
    >
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          today={today}
          returnTo={returnTo}
          actionsDisabled={updating}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}