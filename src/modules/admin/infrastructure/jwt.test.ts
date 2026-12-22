import { describe, expect, test } from "bun:test";
import { signAdminAccessToken, verifyAdminAccessToken } from "@/modules/admin/infrastructure/jwt";

describe("admin jwt", () => {
  test("rejects a tampered token", async () => {
    process.env.JWT_SECRET ??= "test-jwt-secret";
    const token = await signAdminAccessToken(
      { sub: "admin-1", role: "admin", jti: "session-1" },
      new Date(Date.now() + 60_000),
    );
    expect(await verifyAdminAccessToken(`${token}x`)).toBeNull();
  });

  test("rejects an expired token", async () => {
    process.env.JWT_SECRET ??= "test-jwt-secret";
    const token = await signAdminAccessToken(
      { sub: "admin-1", role: "admin", jti: "session-1" },
      new Date(Date.now() - 1_000),
    );
    expect(await verifyAdminAccessToken(token)).toBeNull();
  });
});
