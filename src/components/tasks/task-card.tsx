"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusActions, type TransitionExtras } from "./status-actions";
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/lib/types/task";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusTransition: (
    task: Task,
    next: TaskStatus,
    extras?: TransitionExtras
  ) => void;
  pendingTransition?: boolean;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  try {
    return new Date(value).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch {
    return value;
  }
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusTransition,
  pendingTransition,
}: TaskCardProps) {
  const due = formatDate(task.due_date);

  return (
    <Card className="flex h-full flex-col">
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold">{task.title}</h3>
            <p className="mt-1 line-clamp-2 h-10 text-sm text-muted-foreground">
              {task.description || "\u00A0"}
            </p>
        </div>
          <div className="flex shrink-0 gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onEdit(task)}
              aria-label="Düzenle"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDelete(task)}
              aria-label="Sil"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge className={STATUS_COLORS[task.status]} variant="secondary">
            {STATUS_LABELS[task.status]}
          </Badge>
          <Badge className={PRIORITY_COLORS[task.priority]} variant="secondary">
            {PRIORITY_LABELS[task.priority]}
          </Badge>
          {due ? (
            <span className="text-muted-foreground">Son tarih: {due}</span>
          ) : null}
        </div>

        <div className="mt-auto border-t pt-3">
          <StatusActions
            current={task.status}
            dueDate={task.due_date}
            pending={pendingTransition}
            onTransition={(next, extras) =>
              onStatusTransition(task, next, extras)
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}
