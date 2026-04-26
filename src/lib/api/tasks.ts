import { apiClient } from "./client";
import type {
  PaginatedResponse,
  ResourceResponse,
} from "@/lib/types/api";
import type {
  CreateTaskInput,
  Task,
  TaskListFilters,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
} from "@/lib/types/task";

/**
 * Backend (Laravel TaskResource) status ve priority alanlarını nested obje
 * olarak döndürüyor: { value, label, ... }. Frontend ise düz string enum
 * bekliyor. mapApiTask bu farkı tek noktada normalize eder.
 */
interface ApiTask {
  id: number;
  title: string;
  description: string | null;
  status: { value: TaskStatus; label: string } | TaskStatus;
  priority:
    | { value: TaskPriority; label: string; weight: number }
    | TaskPriority;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}

function unwrapValue<T>(v: T | { value: T }): T {
  return typeof v === "object" && v !== null && "value" in v ? v.value : v;
}

function mapApiTask(t: ApiTask): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: unwrapValue(t.status),
    priority: unwrapValue(t.priority),
    due_date: t.due_date,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}

function buildParams(filters: TaskListFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (filters.status) params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.per_page) params.per_page = filters.per_page;
  if (filters.page) params.page = filters.page;
  return params;
}

export async function listTasks(filters: TaskListFilters = {}): Promise<PaginatedResponse<Task>> {
  const res = await apiClient.get<PaginatedResponse<ApiTask>>("/tasks", {
    params: buildParams(filters),
  });
  return {
    ...res.data,
    data: res.data.data.map(mapApiTask),
  };
}

export async function getTask(id: number): Promise<Task> {
  const res = await apiClient.get<ResourceResponse<ApiTask>>(`/tasks/${id}`);
  return mapApiTask(res.data.data);
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const res = await apiClient.post<ResourceResponse<ApiTask>>("/tasks", input);
  return mapApiTask(res.data.data);
}

export async function updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
  const res = await apiClient.patch<ResourceResponse<ApiTask>>(`/tasks/${id}`, input);
  return mapApiTask(res.data.data);
}

export async function deleteTask(id: number): Promise<void> {
  await apiClient.delete(`/tasks/${id}`);
}
