import { describe, expect, test } from "bun:test";
import { getMongoDb } from "@/shared/infrastructure/mongo/client";
import {
  loginAdmin,
  logoutAdmin,
  readAdminId,
  refreshAdminSession,
  seedAdmin,
} from "@/composition/admin-session";
import { sha256Hex } from "@/shared/infrastructure/crypto";

async function mongoReady() {
  process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27018";
  process.env.MONGODB_DB ??= "sorteo";
  const db = await getMongoDb();
  await db.command({ ping: 1 });
}

describe("admin session", () => {
  test("refresh renews access and logout invalidates the session", async () => {
    await mongoReady();

    process.env.JWT_SECRET ??= "dev-jwt-secret-change-in-prod";
    await seedAdmin();
    const session = await loginAdmin("rudy", process.env.ADMIN_SEED_PASSWORD ?? "rudy2026@", "test");
    expect(await readAdminId(session.access)).toBeTruthy();

    const renewed = await refreshAdminSession(session.refresh, session.csrf);
    expect(renewed).toBeTruthy();
    expect(renewed!.csrf).toBe(session.csrf);
    expect(renewed!.refresh).toBe(session.refresh);
    expect(await refreshAdminSession(session.refresh, session.csrf)).toBeTruthy();
    expect(await readAdminId(renewed!.access)).toBeTruthy();

    await logoutAdmin(renewed!.refresh);
    expect(await readAdminId(renewed!.access)).toBeNull();
    expect(await refreshAdminSession(session.refresh, session.csrf)).toBeNull();
  });

  test("a session older than one day is rejected", async () => {
    await mongoReady();

    process.env.JWT_SECRET ??= "dev-jwt-secret-change-in-prod";
    await seedAdmin();
    const session = await loginAdmin("rudy", process.env.ADMIN_SEED_PASSWORD ?? "rudy2026@", "ttl");
    const db = await getMongoDb();
    await db.collection("refreshTokens").updateOne(
      { tokenHash: sha256Hex(session.refresh) },
      { $set: { sessionExpiresAt: new Date(Date.now() - 1000) } },
    );

    expect(await readAdminId(session.access)).toBeNull();
    expect(await refreshAdminSession(session.refresh)).toBeNull();
  });

  test("refresh without a csrf cookie issues a new csrf", async () => {
    await mongoReady();

    process.env.JWT_SECRET ??= "dev-jwt-secret-change-in-prod";
    await seedAdmin();
    const session = await loginAdmin("rudy", process.env.ADMIN_SEED_PASSWORD ?? "rudy2026@", "csrf");
    const rotated = await refreshAdminSession(session.refresh);
    expect(rotated).toBeTruthy();
    expect(rotated!.csrf).toBeTruthy();
    expect(rotated!.csrf).not.toBe(session.csrf);
  });
});
