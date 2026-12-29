import { describe, expect, test } from "bun:test";
import { ConfigureRaffle } from "@/modules/raffles/application/configure-raffle";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Clock } from "@/shared/domain/clock";
import { DomainError } from "@/shared/domain/errors";

const clock: Clock = { now: () => new Date("2026-12-21T17:00:00.000Z") };

class MemoryRaffles implements RaffleRepository {
  constructor(private raffle: Raffle | null = null) {}
  async findActive() {
    return this.raffle && this.raffle.status !== "archived" ? this.raffle : null;
  }
  async findById(id: string) {
    return this.raffle?.id === id ? this.raffle : null;
  }
  async listArchived() {
    return this.raffle?.status === "archived" ? [this.raffle] : [];
  }
  async save(raffle: Raffle) {
    this.raffle = raffle;
  }
  async reserveTicketNumbers() {
    return null;
  }
}

const schedule = {
  salesStartAt: new Date("2026-12-21T12:00:00.000Z"),
  salesEndAt: new Date("2026-12-28T12:00:00.000Z"),
  drawAt: new Date("2026-12-29T01:00:00.000Z"),
};

describe("ConfigureRaffle", () => {
  test("creates a selling raffle with dates", async () => {
    const raffles = new MemoryRaffles();
    const raffle = await new ConfigureRaffle(raffles, clock).execute({
      name: "Navidad",
      kind: "paid",
      ticketPriceCents: 100,
      ticketsPerParticipant: 1,
      totalTickets: 50,
      winnerCount: 2,
      ...schedule,
    });
    expect(raffle.status).toBe("selling");
    expect(raffle.kind).toBe("paid");
    expect(raffle.drawAt.toISOString()).toBe(schedule.drawAt.toISOString());
  });

  test("creates a free raffle with tickets per participant", async () => {
    const raffles = new MemoryRaffles();
    const raffle = await new ConfigureRaffle(raffles, clock).execute({
      name: "Gratis",
      kind: "free",
      ticketPriceCents: 500,
      ticketsPerParticipant: 2,
      totalTickets: 50,
      winnerCount: 1,
      ...schedule,
    });
    expect(raffle.kind).toBe("free");
    expect(raffle.ticketPriceCents).toBe(0);
    expect(raffle.ticketsPerParticipant).toBe(2);
  });

  test("keeps price locked after sales and still updates dates", async () => {
    const raffles = new MemoryRaffles({
      id: "raffle-1",
      name: "Sorteo",
      kind: "paid",
      ticketPriceCents: 100,
      ticketsPerParticipant: 1,
      totalTickets: 10,
      winnerCount: 1,
      nextTicketNumber: 3,
      soldCount: 2,
      status: "selling",
      ...schedule,
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });
    const nextDraw = new Date("2026-12-22T01:00:00.000Z");
    const raffle = await new ConfigureRaffle(raffles, clock).execute({
      name: "Sorteo adelantado",
      kind: "free",
      ticketPriceCents: 500,
      ticketsPerParticipant: 3,
      totalTickets: 99,
      winnerCount: 4,
      salesStartAt: schedule.salesStartAt,
      salesEndAt: schedule.salesEndAt,
      drawAt: nextDraw,
    });
    expect(raffle.kind).toBe("paid");
    expect(raffle.ticketPriceCents).toBe(100);
    expect(raffle.ticketsPerParticipant).toBe(1);
    expect(raffle.totalTickets).toBe(10);
    expect(raffle.winnerCount).toBe(1);
    expect(raffle.drawAt.toISOString()).toBe(nextDraw.toISOString());
    expect(raffle.name).toBe("Sorteo adelantado");
  });

  test("rejects a draw before sales start", async () => {
    const raffles = new MemoryRaffles();
    await expect(
      new ConfigureRaffle(raffles, clock).execute({
        name: "Sorteo",
        kind: "paid",
        ticketPriceCents: 100,
        ticketsPerParticipant: 1,
        totalTickets: 10,
        winnerCount: 1,
        salesStartAt: schedule.salesStartAt,
        salesEndAt: schedule.salesEndAt,
        drawAt: new Date("2026-12-20T12:00:00.000Z"),
      }),
    ).rejects.toBeInstanceOf(DomainError);
  });
});
