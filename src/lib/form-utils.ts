import type { FieldValues, UseFormSetError } from "react-hook-form";
import { ClientApiError } from "@/lib/api/client";

/**
 * Laravel'in `errors: { field: ["..."] }` cevabını react-hook-form'a aktarır.
 * Tanımlı olmayan field'lar için root.serverError üzerine düşer.
 */
export function applyApiErrorsToForm<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  knownFields: Array<keyof T>
): string {
  if (!(err instanceof ClientApiError)) {
    const message = err instanceof Error ? err.message : "Bilinmeyen hata";
    return message;
  }

  const fieldErrors = err.fieldErrors();
  let touched = false;

  for (const [field, msg] of Object.entries(fieldErrors)) {
    if ((knownFields as string[]).includes(field)) {
      setError(field as never, { type: "server", message: msg });
      touched = true;
    }
  }

  // Field'a düşmemiş kalan hatalar varsa bir summary mesaj döndür.
  const unmappedKeys = Object.keys(fieldErrors).filter(
    (k) => !(knownFields as string[]).includes(k)
  );
  if (unmappedKeys.length > 0) {
    return unmappedKeys.map((k) => fieldErrors[k]).join(" • ");
  }

  if (!touched) {
    return err.body?.message ?? err.message;
  }

  return err.body?.message ?? "";
}
