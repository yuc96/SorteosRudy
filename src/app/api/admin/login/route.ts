import { cookies } from "next/headers";
import { DomainError } from "@/shared/domain/errors";
import {
  ACCESS_COOKIE,
  CSRF_COOKIE,
  REFRESH_COOKIE,
  cookieSecure,
  loginAdmin,
  seedAdmin,
} from "@/composition/admin-session";

export async function POST(request: Request) {
  try {
    await seedAdmin();
    const body = (await request.json()) as { username?: string; password?: string };
    const session = await loginAdmin(
      String(body.username ?? ""),
      String(body.password ?? ""),
      request.headers.get("x-forwarded-for"),
    );
    const jar = await cookies();
    const base = {
      secure: cookieSecure(),
      sameSite: "strict" as const,
      path: "/",
      expires: session.sessionExpiresAt,
    };
    jar.set(ACCESS_COOKIE, session.access, { ...base, httpOnly: true });
    jar.set(REFRESH_COOKIE, session.refresh, { ...base, httpOnly: true });
    jar.set(CSRF_COOKIE, session.csrf, { ...base, httpOnly: false });
    return Response.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof DomainError ? error.message : "Usuario o contraseña incorrectos.";
    return Response.json({ error: message }, { status: 401 });
  }
}
