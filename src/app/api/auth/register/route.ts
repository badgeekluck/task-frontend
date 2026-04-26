import { NextResponse } from "next/server";
import { ApiError, serverFetch } from "@/lib/api/server";
import { setSessionCookie } from "@/lib/auth/session";

interface RegisterResponse {
  token?: string;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { message: "Geçersiz JSON gövdesi" },
      { status: 400 }
    );
  }

  try {
    const data = await serverFetch<RegisterResponse>("/register", {
      method: "POST",
      body,
      requireAuth: false,
    });

    // Eğer Laravel /register direkt token döndürüyorsa otomatik login.
    // Token döndürmüyorsa client redirect /login'e bırakılır.
    if (data?.token) {
      await setSessionCookie(data.token);
    }
    return NextResponse.json({ ok: true, autoLogin: Boolean(data?.token) });
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json(err.body ?? { message: err.message }, {
        status: err.status,
      });
    }
    return NextResponse.json(
      { message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}
