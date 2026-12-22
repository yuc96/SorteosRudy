import { DomainError } from "@/shared/domain/errors";
import type { Clock } from "@/shared/domain/clock";
import type { Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";
import { DrawNextWinner } from "@/modules/draws/application/draw-next-winner";

export class RedrawWinner {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly tickets: TicketRepository,
    private readonly customers: CustomerRepository,
    private readonly draws: DrawRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { raffleId: string; position: number; clientSeed: string }): Promise<Draw> {
    const raffle = await this.raffles.findById(input.raffleId);
    const draw = await this.draws.findByRaffleId(input.raffleId);

    if (!raffle || !draw || !draw.serverSeed) {
      throw new DomainError("El sorteo aún no está listo.", "DRAW_NOT_READY");
    }

    if (raffle.status === "archived") {
      throw new DomainError("Ese sorteo ya está cerrado.", "RAFFLE_ARCHIVED");
    }

    if (!Number.isInteger(input.position) || input.position < 1 || input.position > draw.winners.length) {
      throw new DomainError("Esa posición todavía no tiene ganador.", "INVALID_REDRAW");
    }

    const removed = draw.winners.filter((winner) => winner.position >= input.position);
    for (const winner of removed) {
      await this.tickets.markIssued(winner.ticketId);
    }

    const redraws = [...(draw.redraws ?? [])];
    redraws[input.position - 1] = (redraws[input.position - 1] ?? 0) + 1;
    const kept = draw.winners.filter((winner) => winner.position < input.position);
    const now = this.clock.now();

    await this.draws.save({
      ...draw,
      winners: kept,
      redraws,
      status: kept.length === 0 ? "committed" : "revealed",
      updatedAt: now,
    });
    await this.raffles.save({
      ...raffle,
      status: kept.length === 0 ? "closed" : "drawing",
      updatedAt: now,
    });

    return new DrawNextWinner(
      this.raffles,
      this.tickets,
      this.customers,
      this.draws,
      this.clock,
    ).execute({ raffleId: input.raffleId, clientSeed: input.clientSeed });
  }
}
