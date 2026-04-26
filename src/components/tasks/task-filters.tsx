"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/types/task";

const ALL = "__all__";

export interface TaskFiltersProps {
  search: string;
  status: TaskStatus | "";
  priority: TaskPriority | "";
  perPage: number;
  onSearchChange: (v: string) => void;
  onStatusChange: (v: TaskStatus | "") => void;
  onPriorityChange: (v: TaskPriority | "") => void;
  onPerPageChange: (v: number) => void;
  onReset: () => void;
}

export function TaskFilters(props: TaskFiltersProps) {
  const {
    search,
    status,
    priority,
    perPage,
    onSearchChange,
    onStatusChange,
    onPriorityChange,
    onPerPageChange,
    onReset,
  } = props;

  const hasAnyFilter =
    Boolean(search) || Boolean(status) || Boolean(priority) || perPage !== 15;

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Arama
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Başlık veya açıklama..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="w-full sm:w-44">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Durum
        </label>
        <Select
          value={status === "" ? ALL : status}
          onValueChange={(v) => onStatusChange(v === ALL ? "" : (v as TaskStatus))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Tümü" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tümü</SelectItem>
            {TASK_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-full sm:w-44">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Öncelik
        </label>
        <Select
          value={priority === "" ? ALL : priority}
          onValueChange={(v) =>
            onPriorityChange(v === ALL ? "" : (v as TaskPriority))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Tümü" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tümü</SelectItem>
            {TASK_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-full sm:w-32">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Sayfa boyutu
        </label>
        <Select
          value={String(perPage)}
          onValueChange={(v) => onPerPageChange(Number(v))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 15, 25, 50].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasAnyFilter ? (
        <Button variant="outline" size="icon" onClick={onReset} aria-label="Filtreleri sıfırla">
          <X className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
