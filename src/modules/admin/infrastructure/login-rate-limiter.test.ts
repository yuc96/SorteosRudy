import { describe, expect, test } from "bun:test";
import { assertLoginAllowed, recordLoginFailure } from "@/modules/admin/infrastructure/login-rate-limiter";

describe("login rate limiter", () => {
  test("locks after repeated failures", () => {
    const key = `test-${crypto.randomUUID()}`;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      recordLoginFailure(key, 1_000);
    }

    expect(() => assertLoginAllowed(key, 1_000)).toThrow("Demasiados intentos");
  });
});
