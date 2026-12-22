import { DomainError } from "@/shared/domain/errors";
import type { Clock } from "@/shared/domain/clock";
import { pickIndex } from "@/modules/draws/domain/fair-draw";
import { redrawAttempt, type Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import { customerFullName } from "@/modules/customers/domain/customer";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

export class DrawNextWinner {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly tickets: TicketRepository,
    private readonly customers: CustomerRepository,
    private readonly draws: DrawRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { raffleId: string; clientSeed: string }): Promise<Draw> {
    const raffle = await this.raffles.findById(input.raffleId);
    const draw = await this.draws.findByRaffleId(input.raffleId);

    if (!raffle || !draw || !draw.serverSeed) {
      throw new DomainError("El sorteo aún no está listo.", "DRAW_NOT_READY");
    }

    if (draw.winners.length >= raffle.winnerCount) {
      throw new DomainError("Ya se sortearon todos los ganadores.", "DRAW_COMPLETE");
    }

    const clientSeed = (draw.clientSeed ?? input.clientSeed).trim();
    if (!clientSeed) {
      throw new DomainError("Ingresa la semilla pública del vivo.", "CLIENT_SEED_REQUIRED");
    }

    const position = draw.winners.length + 1;
    const taken = new Set(draw.winners.map((winner) => winner.ticketNumber));
    const remaining = draw.entries.filter((number) => !taken.has(number));
    const index = pickIndex(
      draw.serverSeed,
      clientSeed,
      position,
      remaining.length,
      redrawAttempt(draw, position),
    );
    const ticketNumber = remaining[index];
    const ticket = await this.tickets.findByNumber(raffle.id, ticketNumber);

    if (!ticket) {
      throw new DomainError("No se encontró el boleto ganador.", "TICKET_NOT_FOUND");
    }

    const customer = await this.customers.findById(ticket.customerId);
    const now = this.clock.now();
    const winner = {
      position,
      ticketId: ticket.id,
      ticketNumber: ticket.number,
      publicId: ticket.publicId,
      customerName: customer ? customerFullName(customer) : "Ganador",
      drawnAt: now,
    };

    const winners = [...draw.winners, winner];
    const status = winners.length >= raffle.winnerCount ? "completed" : "revealed";
    const updated: Draw = {
      ...draw,
      clientSeed,
      winners,
      redraws: draw.redraws ?? [],
      status,
      updatedAt: now,
    };

    await this.tickets.markWinner(ticket.id);
    await this.draws.save(updated);
    await this.raffles.save({
      ...raffle,
      status: status === "completed" ? "completed" : "drawing",
      updatedAt: now,
    });

    return updated;
  }
}
