import { NextResponse } from "next/server";
import { ApiError, serverFetch } from "@/lib/api/server";
import { setSessionCookie } from "@/lib/auth/session";

interface LoginResponse {
  token: string;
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
    const data = await serverFetch<LoginResponse>("/login", {
      method: "POST",
      body,
      requireAuth: false,
    });

    if (!data?.token) {
      return NextResponse.json(
        { message: "Beklenmeyen yanıt: token yok" },
        { status: 502 }
      );
    }

    await setSessionCookie(data.token);
    return NextResponse.json({ ok: true });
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
