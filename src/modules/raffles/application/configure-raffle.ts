import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import {
  assertRaffleSchedule,
  raffleKind,
  raffleTicketsPerParticipant,
  type Raffle,
  type RaffleKind,
} from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";

export class ConfigureRaffle {
  constructor(
    private readonly raffles: RaffleRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    name: string;
    kind: RaffleKind;
    ticketPriceCents: number;
    ticketsPerParticipant: number;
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
    const kind = locked && current ? raffleKind(current) : input.kind === "free" ? "free" : "paid";
    const ticketPriceCents = kind === "free" ? 0 : input.ticketPriceCents;
    const ticketsPerParticipant = kind === "free" ? input.ticketsPerParticipant : 1;

    if (!locked) {
      if (input.totalTickets <= 0 || input.winnerCount <= 0) {
        throw new DomainError("El total de boletos y los ganadores deben ser mayores a 0.", "INVALID_RAFFLE");
      }
      if (kind === "paid" && ticketPriceCents <= 0) {
        throw new DomainError("El precio del boleto debe ser mayor a 0.", "INVALID_RAFFLE");
      }
      if (kind === "free" && (!Number.isInteger(ticketsPerParticipant) || ticketsPerParticipant < 1)) {
        throw new DomainError("Los boletos por participante deben ser al menos 1.", "INVALID_RAFFLE");
      }
      if (kind === "free" && ticketsPerParticipant > input.totalTickets) {
        throw new DomainError("No puede haber más boletos por participante que boletos.", "INVALID_RAFFLE");
      }
      if (input.winnerCount > input.totalTickets) {
        throw new DomainError("No puede haber más ganadores que boletos.", "INVALID_RAFFLE");
      }
    }

    const now = this.clock.now();
    const raffle: Raffle = {
      id: current?.id ?? createId(),
      name: input.name.trim() || current?.name || "Sorteo",
      kind,
      ticketPriceCents: locked && current ? current.ticketPriceCents : ticketPriceCents,
      ticketsPerParticipant:
        locked && current ? raffleTicketsPerParticipant(current) : ticketsPerParticipant,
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
