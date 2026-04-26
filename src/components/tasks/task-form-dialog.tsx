"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  type CreateTaskInput,
  type Task,
  type TaskPriority,
  type UpdateTaskInput,
} from "@/lib/types/task";
import { useCreateTask, useUpdateTask } from "@/lib/hooks/use-tasks";
import { applyApiErrorsToForm } from "@/lib/form-utils";

const schema = z.object({
  title: z.string().min(1, "Başlık gerekli").max(255),
  description: z.string().max(5000).optional().or(z.literal("")),
  priority: z.enum(["low", "medium", "high", "critical"]),
  due_date: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;
const FIELDS: Array<keyof FormValues> = ["title", "description", "priority", "due_date"];

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null; // null → create, Task → edit
}

export function TaskFormDialog({ open, onOpenChange, task }: TaskFormDialogProps) {
  const isEdit = task !== null;
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      due_date: "",
    },
  });

  // Edit modunda task değiştiğinde form'u doldur
  useEffect(() => {
    if (open) {
      setServerError(null);
      form.reset({
        title: task?.title ?? "",
        description: task?.description ?? "",
        priority: task?.priority ?? "medium",
        due_date: task?.due_date ? task.due_date.slice(0, 10) : "",
      });
    }
  }, [open, task, form]);

  const create = useCreateTask();
  const update = useUpdateTask();
  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const payload: CreateTaskInput | UpdateTaskInput = {
      title: values.title,
      description: values.description?.trim() ? values.description : null,
      priority: values.priority as TaskPriority,
      due_date: values.due_date ? values.due_date : null,
    };

    try {
      if (isEdit && task) {
        await update.mutateAsync({ id: task.id, input: payload });
      } else {
        await create.mutateAsync(payload as CreateTaskInput);
      }
      onOpenChange(false);
    } catch (err) {
      const summary = applyApiErrorsToForm(err, form.setError, FIELDS);
      setServerError(summary || null);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Görevi Düzenle" : "Yeni Görev"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Mevcut görevin alanlarını güncelleyin."
              : "Yeni bir görev oluşturun."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {serverError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="title">Başlık</Label>
            <Input
              id="title"
              {...form.register("title")}
              aria-invalid={Boolean(form.formState.errors.title)}
            />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Açıklama</Label>
            <Textarea id="description" rows={4} {...form.register("description")} />
            {form.formState.errors.description ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Öncelik</Label>
              <Select
                value={form.watch("priority")}
                onValueChange={(v) =>
                  form.setValue("priority", v as TaskPriority, { shouldDirty: true })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {PRIORITY_LABELS[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.priority ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.priority.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="due_date">Son Tarih</Label>
              <Input
                id="due_date"
                type="date"
                {...form.register("due_date")}
              />
              {form.formState.errors.due_date ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.due_date.message}
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              İptal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending
                ? "Kaydediliyor..."
                : isEdit
                ? "Güncelle"
                : "Oluştur"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
