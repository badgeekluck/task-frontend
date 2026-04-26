"use client";

import { useState } from "react";
import { CheckCircle2, PlayCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  STATUS_LABELS,
  getAllowedTransitions,
  isTerminalStatus,
  type TaskStatus,
} from "@/lib/types/task";

export interface TransitionExtras {
  due_date?: string;
}

interface StatusActionsProps {
  current: TaskStatus;
  dueDate: string | null;
  pending?: boolean;
  onTransition: (next: TaskStatus, extras?: TransitionExtras) => void;
}

const ICONS: Partial<Record<TaskStatus, React.ReactNode>> = {
  in_progress: <PlayCircle className="h-4 w-4" />,
  completed: <CheckCircle2 className="h-4 w-4" />,
  cancelled: <XCircle className="h-4 w-4" />,
};

const VARIANTS: Partial<Record<TaskStatus, "default" | "destructive" | "outline" | "secondary">> = {
  in_progress: "default",
  completed: "default",
  cancelled: "destructive",
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * State machine UI:
 * - Sadece allowedTransitions içindeki status'lara butonlar gösterilir.
 * - Terminal durumlarda buton render edilmez, bilgi notu gösterilir.
 * - "in_progress"e geçiş için due_date zorunlu — yoksa popover ile inline sorulur,
 *   tarih + status aynı PATCH'te birlikte gönderilir.
 */
export function StatusActions({
  current,
  dueDate,
  pending,
  onTransition,
}: StatusActionsProps) {
  const next = getAllowedTransitions(current);

  if (isTerminalStatus(current)) {
    return (
      <p className="text-xs italic text-muted-foreground">
        {STATUS_LABELS[current]} — durum kilitli, geri dönüş yok.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {next.map((target) => {
        const needsDueDate = target === "in_progress" && !dueDate;

        if (needsDueDate) {
          return (
            <StartWithDueDatePopover
              key={target}
              pending={pending}
              onConfirm={(date) =>
                onTransition("in_progress", { due_date: date })
              }
            />
          );
        }

        return (
          <Button
            key={target}
            size="sm"
            variant={VARIANTS[target] ?? "outline"}
            onClick={() => onTransition(target)}
            disabled={pending}
          >
            {ICONS[target]}
            <span>{STATUS_LABELS[target]}</span>
          </Button>
        );
      })}
    </div>
  );
}

interface StartPopoverProps {
  pending?: boolean;
  onConfirm: (date: string) => void;
}

function StartWithDueDatePopover({ pending, onConfirm }: StartPopoverProps) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setDate("");
    setError(null);
  };

  const handleConfirm = () => {
    if (!date) {
      setError("Son tarih gerekli");
      return;
    }
    if (date < todayIsoDate()) {
      setError("Son tarih bugün veya sonrası olmalı");
      return;
    }
    onConfirm(date);
    setOpen(false);
    reset();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <PopoverTrigger asChild>
        <Button size="sm" variant="default" disabled={pending}>
          <PlayCircle className="h-4 w-4" />
          <span>{STATUS_LABELS.in_progress}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">Görev için son tarih</p>
          <p className="text-xs text-muted-foreground">
            Devam eden bir görevin bitiş tarihi olmalı.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="popover-due-date" className="text-xs">
            Son tarih
          </Label>
          <Input
            id="popover-due-date"
            type="date"
            min={todayIsoDate()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setError(null);
            }}
          />
          {error ? (
            <p className="text-xs text-destructive">{error}</p>
          ) : null}
        </div>
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            İptal
          </Button>
          <Button size="sm" onClick={handleConfirm} disabled={pending}>
            Başlat
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
