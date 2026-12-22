import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import { assertRaffleSchedule, type Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";

export class ConfigureRaffle {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    name: string;
    ticketPriceCents: number;
    totalTickets: number;
    winnerCount: number;
    salesStartAt: Date;
    salesEndAt: Date;
    drawAt: Date;
  }): Promise<Raffle> {
    try {
      assertRaffleSchedule(input.salesStartAt, input.salesEndAt, input.drawAt);
    } catch {
      throw new DomainError(
        "Revisa las fechas: la venta debe terminar después de iniciar y el sorteo no puede ser antes.",
        "INVALID_SCHEDULE",
      );
    }

    const current = await this.raffles.findActive();
    const locked = Boolean(current && current.status !== "draft" && current.soldCount > 0);

    if (!locked) {
      if (input.ticketPriceCents <= 0 || input.totalTickets <= 0 || input.winnerCount <= 0) {
        throw new DomainError("Precio, total de boletos y ganadores deben ser mayores a 0.", "INVALID_RAFFLE");
      }
      if (input.winnerCount > input.totalTickets) {
        throw new DomainError("No puede haber más ganadores que boletos.", "INVALID_RAFFLE");
      }
    }

    const now = this.clock.now();
    const raffle: Raffle = {
      id: current?.id ?? createId(),
      name: input.name.trim() || current?.name || "Sorteo",
      ticketPriceCents: locked && current ? current.ticketPriceCents : input.ticketPriceCents,
      totalTickets: locked && current ? current.totalTickets : input.totalTickets,
      winnerCount: locked && current ? current.winnerCount : input.winnerCount,
      nextTicketNumber: current?.nextTicketNumber ?? 1,
      soldCount: current?.soldCount ?? 0,
      status: current?.status === "draft" || !current ? "selling" : current.status,
      salesStartAt: input.salesStartAt,
      salesEndAt: input.salesEndAt,
      drawAt: input.drawAt,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    };

    await this.raffles.save(raffle);
    return raffle;
  }
}
