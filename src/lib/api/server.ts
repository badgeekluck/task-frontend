/**
 * Server-side API client.
 * Sadece Route Handlers ve Server Components içinde kullanılır.
 * HttpOnly cookie'den token okur ve Laravel'a Bearer header ile direkt gider.
 */
import { cookies } from "next/headers";
import type { LaravelErrorBody } from "@/lib/types/api";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8000/api/v1";
const COOKIE_NAME = process.env.COOKIE_NAME ?? "task_token";

export class ApiError extends Error {
  status: number;
  body: LaravelErrorBody | null;

  constructor(status: number, body: LaravelErrorBody | null, message?: string) {
    super(message ?? body?.message ?? `API error ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export interface ServerFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** İstek için Authorization header'ı zorunlu kılma. Default: true */
  requireAuth?: boolean;
}

function buildUrl(path: string, query?: ServerFetchOptions["query"]): string {
  const url = new URL(`${API_BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === "") continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function readToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(COOKIE_NAME)?.value ?? null;
}

// Cold start / geçici 5xx durumlarında idempotent (GET) istekleri için
// otomatik retry. POST/PATCH/DELETE side-effect riski taşıdığı için retry'a
// dahil edilmez — kullanıcı tekrar denemeli.
//
// 5xx ve network error (Laravel henüz cevap vermiyor: connection refused,
// timeout, vs.) durumunda backoff ile yeniden denenir.
//
// Toplam beklenecek max süre: 500 + 1000 + 2000 = 3500ms + fetch süreleri.
const RETRYABLE_METHODS = new Set(["GET"]);
const MAX_ATTEMPTS = 4;
const RETRY_DELAYS_MS = [500, 1000, 2000];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function serverFetch<T = unknown>(
  path: string,
  opts: ServerFetchOptions = {}
): Promise<T> {
  const { body, query, requireAuth = true, headers, ...rest } = opts;
  const method = (rest.method ?? "GET").toString().toUpperCase();
  const isRetryable = RETRYABLE_METHODS.has(method);

  const token = await readToken();
  if (requireAuth && !token) {
    throw new ApiError(401, { message: "Unauthenticated." });
  }

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((headers as Record<string, string>) ?? {}),
  };

  const url = buildUrl(path, query);
  let lastNetworkError: unknown = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const isLastAttempt = attempt === MAX_ATTEMPTS;

    let res: Response;
    try {
      res = await fetch(url, {
        ...rest,
        headers: finalHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: "no-store",
      });
    } catch (err) {
      // Network seviyesinde hata: connection refused, DNS, timeout, vs.
      // Laravel container henüz hazır değilken tipik olarak bu yola düşülür.
      lastNetworkError = err;
      if (!isLastAttempt && isRetryable) {
        await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 2000);
        continue;
      }
      throw new ApiError(
        503,
        null,
        "Sunucuya ulaşılamıyor. Lütfen daha sonra tekrar deneyin."
      );
    }

    if (res.status === 204) return undefined as T;

    let parsed: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { message: text };
      }
    }

    if (!res.ok) {
      const isServerError = res.status >= 500 && res.status < 600;
      if (!isLastAttempt && isRetryable && isServerError) {
        await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 2000);
        continue;
      }
      throw new ApiError(
        res.status,
        parsed as LaravelErrorBody,
        (parsed as LaravelErrorBody)?.message
      );
    }

    return parsed as T;
  }

  // Erişilmez — döngü ya success ya throw ile çıkar.
  throw lastNetworkError instanceof Error
    ? lastNetworkError
    : new ApiError(500, null, "Beklenmeyen akış: tüm denemeler bitti");
}
