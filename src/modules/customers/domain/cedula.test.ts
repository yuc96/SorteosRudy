import { describe, expect, test } from "bun:test";
import { isValidCedula } from "@/modules/customers/domain/cedula";

describe("cedula ecuatoriana", () => {
  test("accepts a well formed id", () => {
    expect(isValidCedula("1712345675")).toBe(true);
  });

  test("rejects a bad verifier", () => {
    expect(isValidCedula("1712345670")).toBe(false);
  });

  test("rejects an unknown province", () => {
    expect(isValidCedula("2512345678")).toBe(false);
  });

  test("rejects a third digit of 6 or more", () => {
    expect(isValidCedula("1762345678")).toBe(false);
  });
});
