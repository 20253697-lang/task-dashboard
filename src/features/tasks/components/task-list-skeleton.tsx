import { Skeleton } from "@/components/ui/skeleton";

export function TaskListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <section
      aria-label="Loading tasks"
      aria-busy="true"
      className="grid gap-4 md:grid-cols-2"
    >
      <span role="status" className="sr-only">
        Loading tasks…
      </span>

      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="rounded-xl border bg-card p-5"
        >
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-24" />
          </div>

          <Skeleton className="mt-4 h-5 w-3/4" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />

          <div className="mt-5 flex justify-between gap-4 border-t pt-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      ))}
    </section>
  );
}