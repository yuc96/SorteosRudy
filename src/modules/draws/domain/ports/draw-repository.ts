import type { Draw } from "@/modules/draws/domain/draw";

export interface DrawRepository {
  findByRaffleId(raffleId: string): Promise<Draw | null>;
  findById(id: string): Promise<Draw | null>;
  save(draw: Draw): Promise<void>;
}
