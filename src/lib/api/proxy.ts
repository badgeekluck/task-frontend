/**
 * Next.js Route Handler → Laravel proxy yardımcısı.
 * Cookie'den token okur, query string'i forward eder, hatayı pass-through yapar.
 */
import { NextResponse } from "next/server";
import { ApiError, serverFetch } from "./server";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export async function proxyToApi(
  req: Request,
  laravelPath: string,
  method: Method
): Promise<NextResponse> {
  const url = new URL(req.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  let body: unknown = undefined;
  if (method !== "GET" && method !== "DELETE") {
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return NextResponse.json(
          { message: "Geçersiz JSON gövdesi" },
          { status: 400 }
        );
      }
    }
  }

  try {
    const data = await serverFetch<unknown>(laravelPath, {
      method,
      body,
      query,
    });
    if (data === undefined) {
      return new NextResponse(null, { status: 204 });
    }
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json(
        err.body ?? { message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json({ message: "Sunucu hatası" }, { status: 500 });
  }
}
