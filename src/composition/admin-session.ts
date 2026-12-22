import { LoginAdmin } from "@/modules/admin/application/login-admin";
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from "@/modules/admin/infrastructure/login-rate-limiter";
import { signAdminAccessToken, verifyAdminAccessToken } from "@/modules/admin/infrastructure/jwt";
import { createId } from "@/shared/domain/ids";
import { DomainError } from "@/shared/domain/errors";
import { accessTtlMs, isSecureCookie, sessionTtlMs } from "@/shared/infrastructure/env";
import { randomToken, sha256Hex } from "@/shared/infrastructure/crypto";
import { createStore } from "@/composition/store";

export const ACCESS_COOKIE = "sr_access";
export const REFRESH_COOKIE = "sr_refresh";
export const CSRF_COOKIE = "sr_csrf";

export function cookieSecure(): boolean {
  return isSecureCookie();
}

export async function seedAdmin() {
  const store = await createStore();
  const username = "rudy";
  const existing = await store.admins.findByUsername(username);
  if (existing) {
    return existing;
  }

  const admin = {
    id: createId(),
    username,
    passwordHash: await store.passwords.hash(process.env.ADMIN_SEED_PASSWORD ?? "rudy2026@"),
    role: "admin" as const,
    createdAt: store.clock.now(),
  };
  await store.admins.save(admin);
  return admin;
}

export async function loginAdmin(username: string, password: string, ip: string | null) {
  const store = await createStore();
  const key = `${ip ?? "local"}:${username.toLowerCase()}`;
  assertLoginAllowed(key);

  try {
    const admin = await new LoginAdmin(store.admins, store.passwords).execute(username, password);
    clearLoginFailures(key);
    const session = await issueSession(store, admin.id);
    await store.audits.append({
      id: createId(),
      actorId: admin.id,
      action: "login_ok",
      detail: admin.username,
      ip,
      createdAt: store.clock.now(),
    });
    return session;
  } catch (error) {
    recordLoginFailure(key);
    await store.audits.append({
      id: createId(),
      actorId: null,
      action: "login_failed",
      detail: username,
      ip,
      createdAt: store.clock.now(),
    });
    if (error instanceof DomainError) {
      throw error;
    }
    throw new DomainError("Usuario o contraseña incorrectos.", "INVALID_CREDENTIALS");
  }
}

async function issueSession(
  store: Awaited<ReturnType<typeof createStore>>,
  adminId: string,
  csrf = randomToken(16),
) {
  const now = store.clock.now();
  const sessionExpiresAt = new Date(now.getTime() + sessionTtlMs());
  const accessExpiresAt = new Date(Math.min(now.getTime() + accessTtlMs(), sessionExpiresAt.getTime()));
  const refresh = randomToken(32);
  const sessionId = createId();
  const access = await signAdminAccessToken(
    { sub: adminId, role: "admin", jti: sessionId },
    accessExpiresAt,
  );

  await store.refreshTokens.save({
    id: sessionId,
    adminId,
    tokenHash: sha256Hex(refresh),
    sessionExpiresAt,
    expiresAt: sessionExpiresAt,
    revokedAt: null,
    createdAt: now,
  });

  return { access, refresh, csrf, accessExpiresAt, sessionExpiresAt };
}

export async function refreshAdminSession(
  refreshToken: string | undefined,
  csrfToken?: string,
) {
  if (!refreshToken) {
    return null;
  }

  const store = await createStore();
  const current = await store.refreshTokens.findByHash(sha256Hex(refreshToken));
  const now = store.clock.now();
  if (!current || current.revokedAt || current.sessionExpiresAt <= now) {
    return null;
  }

  const accessExpiresAt = new Date(
    Math.min(now.getTime() + accessTtlMs(), current.sessionExpiresAt.getTime()),
  );
  const access = await signAdminAccessToken(
    { sub: current.adminId, role: "admin", jti: current.id },
    accessExpiresAt,
  );
  const csrf = csrfToken?.trim() ? csrfToken : randomToken(16);
  return {
    access,
    refresh: refreshToken,
    csrf,
    accessExpiresAt,
    sessionExpiresAt: current.sessionExpiresAt,
  };
}

export async function logoutAdmin(refreshToken: string | undefined) {
  const store = await createStore();
  if (refreshToken) {
    const current = await store.refreshTokens.findByHash(sha256Hex(refreshToken));
    if (current) {
      await store.refreshTokens.revokeAllForAdmin(current.adminId, store.clock.now());
      await store.audits.append({
        id: createId(),
        actorId: current.adminId,
        action: "logout",
        detail: "session closed",
        ip: null,
        createdAt: store.clock.now(),
      });
    }
  }
}

export async function readAdminId(accessToken: string | undefined) {
  if (!accessToken) {
    return null;
  }
  const claims = await verifyAdminAccessToken(accessToken);
  if (!claims) {
    return null;
  }

  const store = await createStore();
  const session = await store.refreshTokens.findById(claims.jti);
  if (
    !session ||
    session.revokedAt ||
    session.adminId !== claims.sub ||
    session.sessionExpiresAt <= store.clock.now()
  ) {
    return null;
  }

  return claims.sub;
}
