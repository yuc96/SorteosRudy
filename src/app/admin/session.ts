import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DomainError } from "@/shared/domain/errors";
import {
  ACCESS_COOKIE,
  CSRF_COOKIE,
  REFRESH_COOKIE,
  cookieSecure,
  loginAdmin,
  logoutAdmin,
  readAdminId,
} from "@/composition/admin-session";

export async function currentAdminId(): Promise<string | null> {
  await connection();
  const jar = await cookies();
  return readAdminId(jar.get(ACCESS_COOKIE)?.value);
}

export async function requireAdminId(): Promise<string> {
  const adminId = await currentAdminId();
  if (!adminId) {
    redirect("/admin/login");
  }
  return adminId;
}

export async function signIn(username: string, password: string, ip: string | null) {
  const session = await loginAdmin(username, password, ip);
  const jar = await cookies();
  const secure = cookieSecure();
  const base = {
    secure,
    sameSite: "strict" as const,
    path: "/",
    expires: session.sessionExpiresAt,
  };
  jar.set(ACCESS_COOKIE, session.access, { ...base, httpOnly: true });
  jar.set(REFRESH_COOKIE, session.refresh, { ...base, httpOnly: true });
  jar.set(CSRF_COOKIE, session.csrf, { ...base, httpOnly: false });
}

export async function signOut() {
  const jar = await cookies();
  await logoutAdmin(jar.get(REFRESH_COOKIE)?.value);
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  jar.delete(CSRF_COOKIE);
}

export const CSRF_MISMATCH_MESSAGE = "La sesión no coincide. Vuelve a intentar.";

export async function assertCsrf(formData: FormData) {
  const jar = await cookies();
  const cookie = jar.get(CSRF_COOKIE)?.value;
  const field = String(formData.get("csrf") ?? "");
  if (!cookie || cookie !== field) {
    throw new Error(CSRF_MISMATCH_MESSAGE);
  }
}

export function adminActionError(error: unknown, fallback: string): string {
  if (error instanceof DomainError) {
    return error.message;
  }
  if (error instanceof Error && error.message === CSRF_MISMATCH_MESSAGE) {
    return error.message;
  }
  return fallback;
}

export async function csrfValue(): Promise<string> {
  const jar = await cookies();
  return jar.get(CSRF_COOKIE)?.value ?? "";
}
