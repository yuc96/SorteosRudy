import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import { commitServerSeed, hashEntries } from "@/modules/draws/domain/fair-draw";
import type { Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { SeedGenerator } from "@/modules/draws/domain/ports/seed-generator";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

export class CommitDraw {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly tickets: TicketRepository,
    private readonly draws: DrawRepository,
    private readonly seeds: SeedGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(raffleId: string): Promise<Draw> {
    const raffle = await this.raffles.findById(raffleId);
    if (!raffle) {
      throw new DomainError("Sorteo no encontrado.", "RAFFLE_NOT_FOUND");
    }

    const existing = await this.draws.findByRaffleId(raffleId);
    if (existing) {
      return existing;
    }

    const tickets = await this.tickets.listByRaffle(raffleId);
    if (tickets.length === 0) {
      throw new DomainError("No hay boletos emitidos para sortear.", "NO_TICKETS");
    }

    const entries = tickets.map((ticket) => ticket.number).sort();
    const serverSeed = this.seeds.serverSeed();
    const now = this.clock.now();
    const draw: Draw = {
      id: createId(),
      raffleId,
      status: "committed",
      entries,
      entriesHash: hashEntries(entries),
      commitHash: commitServerSeed(serverSeed),
      serverSeed,
      clientSeed: null,
      winners: [],
      redraws: [],
      createdAt: now,
      updatedAt: now,
    };

    await this.raffles.save({ ...raffle, status: "closed", updatedAt: now });
    await this.draws.save(draw);
    return { ...draw, serverSeed: null };
  }
}
