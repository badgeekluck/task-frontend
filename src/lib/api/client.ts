/**
 * Browser-side API client.
 * /api/* (Next.js Route Handlers) ile konuşur. Bu route handler'lar
 * HttpOnly cookie'yi okuyup Laravel'a Bearer header ile proxy eder.
 *
 * Bu sayede browser, token'a hiçbir zaman doğrudan erişmez (XSS dayanımı).
 */
import axios, { AxiosError, type AxiosInstance } from "axios";
import type { LaravelErrorBody } from "@/lib/types/api";

export class ClientApiError extends Error {
  status: number;
  body: LaravelErrorBody | null;

  constructor(status: number, body: LaravelErrorBody | null, message?: string) {
    super(message ?? body?.message ?? `API error ${status}`);
    this.name = "ClientApiError";
    this.status = status;
    this.body = body;
  }

  /** Field bazlı validation hatalarını react-hook-form'a vermek için. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    if (!this.body?.errors) return out;
    for (const [field, messages] of Object.entries(this.body.errors)) {
      out[field] = messages[0] ?? "Geçersiz değer";
    }
    return out;
  }
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: "/api",
  headers: { Accept: "application/json" },
  // HttpOnly cookie aynı origin'de zaten eklenir.
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError<LaravelErrorBody>) => {
    if (!error.response) {
      return Promise.reject(
        new ClientApiError(0, null, "Sunucuya ulaşılamadı")
      );
    }
    const { status, data } = error.response;

    // Tarayıcıda 401 görürsek session expired → /login.
    // Pencere kontrolü SSR güvenliği için.
    if (status === 401 && typeof window !== "undefined") {
      const onAuthPage = ["/login", "/register"].some((p) =>
        window.location.pathname.startsWith(p)
      );
      if (!onAuthPage) {
        window.location.href = `/login?next=${encodeURIComponent(
          window.location.pathname + window.location.search
        )}`;
      }
    }

    return Promise.reject(new ClientApiError(status, data ?? null));
  }
);
