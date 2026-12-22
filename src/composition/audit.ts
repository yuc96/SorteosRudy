import { commitServerSeed, hashEntries, pickIndex } from "@/modules/draws/domain/fair-draw";
import { publicDraw } from "@/composition/commerce";

export async function auditPublicDraw() {
  const draw = await publicDraw();
  if (!draw) {
    return null;
  }

  const recomputed = draw.serverSeed
    ? draw.winners.map((winner, index) => {
        const taken = new Set(draw.winners.slice(0, index).map((item) => item.ticketNumber));
        const remaining = draw.entries.filter((number) => !taken.has(number));
        const picked = pickIndex(
          draw.serverSeed!,
          draw.clientSeed ?? "",
          index + 1,
          remaining.length,
          draw.redraws?.[index] ?? 0,
        );
        return remaining[picked];
      })
    : [];

  return {
    ...draw,
    entriesOk: hashEntries(draw.entries) === draw.entriesHash,
    hashOk: draw.serverSeed ? commitServerSeed(draw.serverSeed) === draw.commitHash : null,
    recomputed,
  };
}
