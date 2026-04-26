import { NextResponse } from "next/server";
import { ApiError, serverFetch } from "@/lib/api/server";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST() {
  try {
    await serverFetch<void>("/logout", { method: "POST" });
  } catch (err) {
    // Token zaten geçersizse de çerezi temizleyelim.
    if (!(err instanceof ApiError)) {
      // network vs.
    }
  } finally {
    await clearSessionCookie();
  }
  return NextResponse.json({ ok: true });
}
