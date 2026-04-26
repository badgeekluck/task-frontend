/**
 * Cookie / session helper'ları. Sadece server-side.
 */
import { cookies } from "next/headers";

const COOKIE_NAME = process.env.COOKIE_NAME ?? "task_token";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 gün

export interface Session {
  token: string;
}

export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  const token = c.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return { token };
}

export async function setSessionCookie(token: string): Promise<void> {
  const c = await cookies();
  c.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const c = await cookies();
  c.delete(COOKIE_NAME);
}
