import { DomainError } from "@/shared/domain/errors";
import { createId, createPublicId, padTicketNumber } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import type { Order } from "@/modules/orders/domain/order";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Ticket } from "@/modules/tickets/domain/ticket";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

export class IssueTickets {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly tickets: TicketRepository,
    private readonly clock: Clock,
  ) {}

  async execute(order: Order): Promise<Ticket[]> {
    const existing = await this.tickets.listByOrder(order.id);
    if (existing.length > 0) {
      return existing;
    }

    const raffle = await this.raffles.findById(order.raffleId);
    if (!raffle) {
      throw new DomainError("Sorteo no encontrado.", "RAFFLE_NOT_FOUND");
    }

    const start = await this.raffles.reserveTicketNumbers(raffle.id, order.quantity);
    if (start === null) {
      throw new DomainError("No quedan suficientes boletos.", "SOLD_OUT");
    }

    const now = this.clock.now();
    const issued: Ticket[] = [];
    for (let offset = 0; offset < order.quantity; offset += 1) {
      issued.push({
        id: createId(),
        publicId: createPublicId(),
        raffleId: order.raffleId,
        orderId: order.id,
        customerId: order.customerId,
        number: padTicketNumber(start + offset, raffle.totalTickets),
        status: "issued",
        createdAt: now,
      });
    }

    await this.tickets.saveMany(issued);
    return issued;
  }
}
