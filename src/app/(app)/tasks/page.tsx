import { Suspense } from "react";
import { TasksView } from "./tasks-view";

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-48 animate-pulse rounded bg-muted/40" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-lg border bg-muted/40"
              />
            ))}
          </div>
        </div>
      }
    >
      <TasksView />
    </Suspense>
  );
}
