import { describe, expect, test } from "bun:test";
import { parseEcuadorMobile } from "@/modules/messaging/domain/phone";

describe("celular Ecuador", () => {
  test("accepts a local mobile and stores it with country code", () => {
    expect(parseEcuadorMobile("0991234567")).toBe("593991234567");
  });

  test("accepts a mobile already written with 593", () => {
    expect(parseEcuadorMobile("+593 99 123 4567")).toBe("593991234567");
  });

  test("rejects a landline", () => {
    expect(parseEcuadorMobile("022345678")).toBeNull();
  });

  test("rejects a short number", () => {
    expect(parseEcuadorMobile("099123456")).toBeNull();
  });

  test("rejects a number that does not start with 9 after 593", () => {
    expect(parseEcuadorMobile("593221234567")).toBeNull();
  });
});
