import { describe, expect, test } from "bun:test";
import { CloseRaffle } from "@/modules/raffles/application/close-raffle";
import type { Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Clock } from "@/shared/domain/clock";
import { DomainError } from "@/shared/domain/errors";

const clock: Clock = { now: () => new Date("2026-12-21T17:00:00.000Z") };

class MemoryRaffles implements RaffleRepository {
  constructor(public raffle: Raffle) {}
  async findActive() {
    return this.raffle.status === "archived" ? null : this.raffle;
  }
  async findById(id: string) {
    return this.raffle.id === id ? this.raffle : null;
  }
  async listArchived() {
    return this.raffle.status === "archived" ? [this.raffle] : [];
  }
  async save(raffle: Raffle) {
    this.raffle = raffle;
  }
  async reserveTicketNumbers() {
    return null;
  }
}

class MemoryDraws implements DrawRepository {
  constructor(private draw: Draw) {}
  async findByRaffleId() {
    return this.draw;
  }
  async findById() {
    return this.draw;
  }
  async save(draw: Draw) {
    this.draw = draw;
  }
}

const raffle: Raffle = {
  id: "raffle-1",
  name: "Sorteo",
  kind: "paid",
  ticketPriceCents: 100,
  ticketsPerParticipant: 1,
  totalTickets: 10,
  winnerCount: 1,
  nextTicketNumber: 2,
  soldCount: 1,
  status: "completed",
  salesStartAt: clock.now(),
  salesEndAt: clock.now(),
  drawAt: clock.now(),
  createdAt: clock.now(),
  updatedAt: clock.now(),
};

describe("CloseRaffle", () => {
  test("archives a raffle after every winner is drawn", async () => {
    const raffles = new MemoryRaffles(raffle);
    const draws = new MemoryDraws({
      id: "draw-1",
      raffleId: "raffle-1",
      status: "completed",
      entries: ["0001"],
      entriesHash: "hash",
      commitHash: "commit",
      serverSeed: "seed",
      clientSeed: "vivo",
      winners: [
        {
          position: 1,
          ticketId: "t1",
          ticketNumber: "0001",
          publicId: "pub",
          customerName: "Ana Perez",
          drawnAt: clock.now(),
        },
      ],
      redraws: [],
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });

    const closed = await new CloseRaffle(raffles, draws, clock).execute("raffle-1");
    expect(closed.status).toBe("archived");
    expect(await raffles.findActive()).toBeNull();
  });

  test("refuses to close before the last winner", async () => {
    const raffles = new MemoryRaffles(raffle);
    const draws = new MemoryDraws({
      id: "draw-1",
      raffleId: "raffle-1",
      status: "committed",
      entries: ["0001"],
      entriesHash: "hash",
      commitHash: "commit",
      serverSeed: "seed",
      clientSeed: null,
      winners: [],
      redraws: [],
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });

    await expect(new CloseRaffle(raffles, draws, clock).execute("raffle-1")).rejects.toBeInstanceOf(
      DomainError,
    );
  });
});
