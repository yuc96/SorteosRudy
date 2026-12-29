import { describe, expect, test } from "bun:test";
import { publicRaffleTitle } from "@/shared/domain/public-raffle-title";

describe("public raffle title", () => {
  test("prefixes Sorteo when the name does not already start with it", () => {
    expect(publicRaffleTitle("Rudy")).toBe("Sorteo Rudy");
  });

  test("does not duplicate Sorteo", () => {
    expect(publicRaffleTitle("Sorteo Rudy")).toBe("Sorteo Rudy");
  });

  test("removes the word gratis from the visible title", () => {
    expect(publicRaffleTitle("Sorteo QA gratis")).toBe("Sorteo QA");
  });

  test("falls back to Sorteo when the name is empty", () => {
    expect(publicRaffleTitle("")).toBe("Sorteo");
  });
});
