import type { Task } from "../schema";
import { TaskCard } from "./task-card";

type TaskListProps = {
  tasks: Task[];
  today: string;
  updating: boolean;
};

export function TaskList({ tasks, today, updating }: TaskListProps) {
  return (
    <ul
      className={`grid gap-4 transition-opacity motion-reduce:transition-none md:grid-cols-2 ${
        updating ? "opacity-60" : "opacity-100"
      }`}
    >
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} today={today} />
      ))}
    </ul>
  );
}