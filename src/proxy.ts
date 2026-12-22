import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  CSRF_COOKIE,
  readAdminId,
  refreshAdminSession,
} from "@/composition/admin-session";
import { cookieSecure } from "@/composition/admin-session";
import { optionalEnv } from "@/shared/infrastructure/env";

function isFlightOrAction(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return true;
  }
  return request.nextUrl.searchParams.has("_rsc") || Boolean(request.headers.get("next-action"));
}

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=()");
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; frame-ancestors 'none'",
  );
  if (optionalEnv("APP_PUBLIC_URL").startsWith("https://")) {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();
  applySecurityHeaders(response);

  const adminPage = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const adminApi = pathname.startsWith("/api/admin") && pathname !== "/api/admin/login";
  if (!adminPage && !adminApi) {
    return response;
  }

  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const adminId = await readAdminId(access);
  if (adminId) {
    return response;
  }

  const refreshed = await refreshAdminSession(
    request.cookies.get(REFRESH_COOKIE)?.value,
    request.cookies.get(CSRF_COOKIE)?.value,
  );
  if (!refreshed) {
    if (adminApi) {
      const unauthorized = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      applySecurityHeaders(unauthorized);
      return unauthorized;
    }
    if (isFlightOrAction(request)) {
      const next = NextResponse.next();
      applySecurityHeaders(next);
      return next;
    }
    const login = NextResponse.redirect(new URL("/admin/login", request.url));
    applySecurityHeaders(login);
    return login;
  }

  const secure = cookieSecure();
  const next = NextResponse.next();
  applySecurityHeaders(next);
  const base = {
    secure,
    sameSite: "strict" as const,
    path: "/",
    expires: refreshed.sessionExpiresAt,
  };
  next.cookies.set(ACCESS_COOKIE, refreshed.access, { ...base, httpOnly: true });
  next.cookies.set(REFRESH_COOKIE, refreshed.refresh, { ...base, httpOnly: true });
  next.cookies.set(CSRF_COOKIE, refreshed.csrf, { ...base, httpOnly: false });
  return next;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
