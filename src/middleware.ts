import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = process.env.COOKIE_NAME ?? "task_token";

const PUBLIC_PATHS = ["/login", "/register"];
const PROTECTED_PREFIXES = ["/tasks"];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasToken = Boolean(req.cookies.get(COOKIE_NAME)?.value);

  // Auth sayfalarına gelen logged-in kullanıcı → /tasks
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (hasToken) {
      const url = req.nextUrl.clone();
      url.pathname = "/tasks";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // Protected — token yoksa /login
  if (PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!hasToken) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // /api/* ve _next/* dışındaki tüm sayfalar
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
