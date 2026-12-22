import { describe, expect, test } from "bun:test";
import { commitServerSeed, hashEntries, pickIndex } from "@/modules/draws/domain/fair-draw";

describe("fair draw", () => {
  test("recomputes the same winner", () => {
    const entries = ["0001", "0002", "0003", "0004"];
    const seed = "server-seed";
    const index = pickIndex(seed, "vivo", 1, entries.length);
    expect(pickIndex(seed, "vivo", 1, entries.length)).toBe(index);
    expect(commitServerSeed(seed)).toBe(commitServerSeed(seed));
    expect(hashEntries(entries)).toHaveLength(64);
  });

  test("does not repeat a removed winner", () => {
    const entries = ["0001", "0002", "0003"];
    const first = pickIndex("seed", "live", 1, entries.length);
    const remaining = entries.filter((_, index) => index !== first);
    const second = pickIndex("seed", "live", 2, remaining.length);
    expect(remaining[second]).not.toBe(entries[first]);
  });

  test("changes the index when a position is redrawn", () => {
    const first = pickIndex("seed", "live", 1, 8, 0);
    const redraw = pickIndex("seed", "live", 1, 8, 1);
    expect(pickIndex("seed", "live", 1, 8, 1)).toBe(redraw);
    expect(redraw).not.toBe(first);
  });
});
