"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TaskFilters } from "@/components/tasks/task-filters";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { DeleteConfirmDialog } from "@/components/tasks/delete-confirm-dialog";
import { Pagination } from "@/components/tasks/pagination";
import { useDebounce } from "@/lib/hooks/use-debounce";
import {
  useDeleteTask,
  useTasks,
  useUpdateTask,
} from "@/lib/hooks/use-tasks";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  canTransition,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/types/task";

function parseStatus(v: string | null): TaskStatus | "" {
  if (v && (TASK_STATUSES as readonly string[]).includes(v)) {
    return v as TaskStatus;
  }
  return "";
}
function parsePriority(v: string | null): TaskPriority | "" {
  if (v && (TASK_PRIORITIES as readonly string[]).includes(v)) {
    return v as TaskPriority;
  }
  return "";
}

export function TasksView() {
  const router = useRouter();
  const params = useSearchParams();

  const [search, setSearch] = useState<string>(params.get("search") ?? "");
  const [status, setStatus] = useState<TaskStatus | "">(parseStatus(params.get("status")));
  const [priority, setPriority] = useState<TaskPriority | "">(parsePriority(params.get("priority")));
  const [perPage, setPerPage] = useState<number>(Number(params.get("per_page")) || 15);
  const [page, setPage] = useState<number>(Number(params.get("page")) || 1);

  const debouncedSearch = useDebounce(search, 350);

  // Filtre değişince sayfayı 1'e çek
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, priority, perPage]);

  // State → URL
  useEffect(() => {
    const sp = new URLSearchParams();
    if (debouncedSearch) sp.set("search", debouncedSearch);
    if (status) sp.set("status", status);
    if (priority) sp.set("priority", priority);
    if (perPage !== 15) sp.set("per_page", String(perPage));
    if (page !== 1) sp.set("page", String(page));
    const qs = sp.toString();
    router.replace(qs ? `/tasks?${qs}` : "/tasks", { scroll: false });
  }, [debouncedSearch, status, priority, perPage, page, router]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: status || undefined,
      priority: priority || undefined,
      per_page: perPage,
      page,
    }),
    [debouncedSearch, status, priority, perPage, page]
  );

  const query = useTasks(filters);
  const update = useUpdateTask();
  const remove = useDeleteTask();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const openCreate = () => {
    setEditingTask(null);
    setFormOpen(true);
  };
  const openEdit = (task: Task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleStatusTransition = useCallback(
    (
      task: Task,
      next: TaskStatus,
      extras?: { due_date?: string }
    ) => {
      if (!canTransition(task.status, next)) {
        toast.error("Bu durum geçişi geçerli değil");
        return;
      }
      update.mutate({
        id: task.id,
        input: {
          status: next,
          ...(extras?.due_date ? { due_date: extras.due_date } : {}),
        },
      });
    },
    [update]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!deletingTask) return;
    const id = deletingTask.id;
    remove.mutate(id, {
      onSettled: () => setDeletingTask(null),
    });
  }, [deletingTask, remove]);

  const reset = () => {
    setSearch("");
    setStatus("");
    setPriority("");
    setPerPage(15);
    setPage(1);
  };

  const tasks = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Görevler</h1>
          <p className="text-sm text-muted-foreground">
            Tüm görevlerinizi yönetin.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Yeni Görev
        </Button>
      </div>

      <TaskFilters
        search={search}
        status={status}
        priority={priority}
        perPage={perPage}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onPriorityChange={setPriority}
        onPerPageChange={setPerPage}
        onReset={reset}
      />

      {query.isError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Görevler yüklenemedi: {(query.error as Error)?.message ?? "bilinmeyen hata"}
        </div>
      ) : null}

      {query.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-lg border bg-muted/40"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-md border bg-background p-8 text-center text-sm text-muted-foreground">
          Filtrelere uyan görev bulunamadı.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={openEdit}
              onDelete={setDeletingTask}
              onStatusTransition={handleStatusTransition}
              pendingTransition={
                update.isPending && update.variables?.id === task.id
              }
            />
          ))}
        </div>
      )}

      {meta ? (
        <Pagination
          currentPage={meta.current_page}
          lastPage={meta.last_page}
          total={meta.total}
          from={meta.from}
          to={meta.to}
          onPageChange={setPage}
          disabled={query.isFetching}
        />
      ) : null}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editingTask}
      />

      <DeleteConfirmDialog
        open={deletingTask !== null}
        task={deletingTask}
        pending={remove.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
