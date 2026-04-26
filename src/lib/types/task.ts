export const TASK_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = [
  "low",
  "medium",
  "high",
  "critical",
] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

// State machine — geçerli geçişler.
// pending → in_progress, cancelled
// in_progress → completed, cancelled
// completed, cancelled → terminal
export const ALLOWED_TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  pending: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function getAllowedTransitions(current: TaskStatus): readonly TaskStatus[] {
  return ALLOWED_TRANSITIONS[current];
}

export function isTerminalStatus(status: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

// UI labels (TR)
export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Beklemede",
  in_progress: "Devam Ediyor",
  completed: "Tamamlandı",
  cancelled: "İptal Edildi",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
  critical: "Kritik",
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: "bg-yellow-100 text-yellow-900 hover:bg-yellow-100",
  in_progress: "bg-blue-100 text-blue-900 hover:bg-blue-100",
  completed: "bg-green-100 text-green-900 hover:bg-green-100",
  cancelled: "bg-gray-200 text-gray-700 hover:bg-gray-200",
};

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-800 hover:bg-slate-100",
  medium: "bg-sky-100 text-sky-900 hover:bg-sky-100",
  high: "bg-orange-100 text-orange-900 hover:bg-orange-100",
  critical: "bg-red-100 text-red-900 hover:bg-red-100",
};

export interface TaskListFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  priority: TaskPriority;
  due_date?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
