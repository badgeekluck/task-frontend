"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from "@/lib/api/tasks";
import { ClientApiError } from "@/lib/api/client";
import type {
  CreateTaskInput,
  Task,
  TaskListFilters,
  UpdateTaskInput,
} from "@/lib/types/task";

export const taskKeys = {
  all: ["tasks"] as const,
  list: (filters: TaskListFilters) => [...taskKeys.all, "list", filters] as const,
  detail: (id: number) => [...taskKeys.all, "detail", id] as const,
};

export function useTasks(filters: TaskListFilters) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => listTasks(filters),
    placeholderData: keepPreviousData,
  });
}

export function useTask(id: number | null) {
  return useQuery({
    queryKey: id ? taskKeys.detail(id) : ["tasks", "detail", "noop"],
    queryFn: () => getTask(id as number),
    enabled: id !== null,
  });
}

function handleMutationError(action: string, err: unknown) {
  if (err instanceof ClientApiError) {
    toast.error(err.body?.message ?? `${action} başarısız (${err.status})`);
  } else {
    toast.error(`${action} sırasında bilinmeyen hata`);
  }
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onSuccess: (task) => {
      toast.success("Görev oluşturuldu");
      qc.invalidateQueries({ queryKey: taskKeys.all });
      return task;
    },
    onError: (err) => handleMutationError("Görev oluşturma", err),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateTaskInput }) =>
      updateTask(id, input),
    onSuccess: (task) => {
      toast.success("Görev güncellendi");
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.setQueryData<Task>(taskKeys.detail(task.id), task);
    },
    onError: (err) => handleMutationError("Görev güncelleme", err),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTask(id),
    onSuccess: () => {
      toast.success("Görev silindi");
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
    onError: (err) => handleMutationError("Görev silme", err),
  });
}
