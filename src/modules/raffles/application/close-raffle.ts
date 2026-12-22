import { DomainError } from "@/shared/domain/errors";
import type { Clock } from "@/shared/domain/clock";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";

export class CloseRaffle {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly draws: DrawRepository,
    private readonly clock: Clock,
  ) {}

  async execute(raffleId: string): Promise<Raffle> {
    const raffle = await this.raffles.findById(raffleId);
    if (!raffle) {
      throw new DomainError("Sorteo no encontrado.", "RAFFLE_NOT_FOUND");
    }

    const draw = await this.draws.findByRaffleId(raffleId);
    if (!draw || draw.winners.length < raffle.winnerCount) {
      throw new DomainError("Todavía faltan ganadores por sortear.", "DRAW_INCOMPLETE");
    }

    const updated: Raffle = {
      ...raffle,
      status: "archived",
      updatedAt: this.clock.now(),
    };
    await this.raffles.save(updated);
    return updated;
  }
}
