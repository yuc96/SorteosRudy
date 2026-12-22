import { createHmac, createHash } from "node:crypto";

export function hashEntries(entries: string[]): string {
  return createHash("sha256").update(entries.join("\n")).digest("hex");
}

export function commitServerSeed(serverSeed: string): string {
  return createHash("sha256").update(serverSeed).digest("hex");
}

export function pickIndex(
  serverSeed: string,
  clientSeed: string,
  position: number,
  remaining: number,
  attempt = 0,
): number {
  if (remaining <= 0) {
    throw new Error("No remaining tickets");
  }

  let counter = 0;
  while (counter < 1000) {
    const message =
      attempt === 0
        ? `${clientSeed}:${position}:${counter}`
        : `${clientSeed}:${position}:${attempt}:${counter}`;
    const digest = createHmac("sha256", serverSeed).update(message).digest();
    const value = digest.readUIntBE(0, 6);
    const limit = Math.floor(0x1_0000_0000_0000 / remaining) * remaining;
    if (value < limit) {
      return value % remaining;
    }
    counter += 1;
  }

  throw new Error("Unable to pick a fair index");
}
