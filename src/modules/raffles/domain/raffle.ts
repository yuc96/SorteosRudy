export type RaffleStatus = "draft" | "selling" | "closed" | "drawing" | "completed" | "archived";

export type RaffleKind = "paid" | "free";

export type Raffle = {
  id: string;
  name: string;
  kind: RaffleKind;
  ticketPriceCents: number;
  ticketsPerParticipant: number;
  totalTickets: number;
  winnerCount: number;
  nextTicketNumber: number;
  soldCount: number;
  status: RaffleStatus;
  salesStartAt: Date;
  salesEndAt: Date;
  drawAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export function raffleKind(raffle: Pick<Raffle, "kind"> | { kind?: RaffleKind }): RaffleKind {
  return raffle.kind === "free" ? "free" : "paid";
}

export function isFreeRaffle(raffle: Pick<Raffle, "kind"> | { kind?: RaffleKind }): boolean {
  return raffleKind(raffle) === "free";
}

export function raffleTicketsPerParticipant(
  raffle: Pick<Raffle, "kind" | "ticketsPerParticipant"> | { kind?: RaffleKind; ticketsPerParticipant?: number },
): number {
  if (!isFreeRaffle(raffle)) {
    return 1;
  }
  return raffle.ticketsPerParticipant && raffle.ticketsPerParticipant >= 1 ? raffle.ticketsPerParticipant : 1;
}

export function remainingTickets(raffle: Raffle): number {
  return Math.max(0, raffle.totalTickets - raffle.soldCount);
}

export function isSalesOpen(raffle: Raffle, now: Date): boolean {
  return raffle.status === "selling" && now >= raffle.salesStartAt && now <= raffle.salesEndAt;
}

export function assertRaffleSchedule(salesStartAt: Date, salesEndAt: Date, drawAt: Date): void {
  if (Number.isNaN(salesStartAt.getTime()) || Number.isNaN(salesEndAt.getTime()) || Number.isNaN(drawAt.getTime())) {
    throw new Error("INVALID_SCHEDULE");
  }
  if (salesEndAt <= salesStartAt) {
    throw new Error("INVALID_SCHEDULE");
  }
  if (drawAt < salesStartAt) {
    throw new Error("INVALID_SCHEDULE");
  }
}
