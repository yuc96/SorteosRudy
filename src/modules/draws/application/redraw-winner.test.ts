import { describe, expect, test } from "bun:test";
import { DrawNextWinner } from "@/modules/draws/application/draw-next-winner";
import { RedrawWinner } from "@/modules/draws/application/redraw-winner";
import type { Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Ticket } from "@/modules/tickets/domain/ticket";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";
import type { Clock } from "@/shared/domain/clock";

const clock: Clock = { now: () => new Date("2026-12-21T17:00:00.000Z") };

class MemoryRaffles implements RaffleRepository {
  constructor(public raffle: Raffle) {}
  async findActive() {
    return this.raffle;
  }
  async findById(id: string) {
    return this.raffle.id === id ? this.raffle : null;
  }
  async listArchived() {
    return [];
  }
  async save(raffle: Raffle) {
    this.raffle = raffle;
  }
  async reserveTicketNumbers() {
    return null;
  }
}

class MemoryTickets implements TicketRepository {
  constructor(public items: Ticket[]) {}
  async findByPublicId(publicId: string) {
    return this.items.find((item) => item.publicId === publicId) ?? null;
  }
  async findByNumber(raffleId: string, number: string) {
    return this.items.find((item) => item.raffleId === raffleId && item.number === number) ?? null;
  }
  async listByRaffle(raffleId: string) {
    return this.items.filter((item) => item.raffleId === raffleId);
  }
  async listByOrder() {
    return this.items;
  }
  async list() {
    return this.items;
  }
  async saveMany(tickets: Ticket[]) {
    this.items.push(...tickets);
  }
  async markWinner(ticketId: string) {
    const ticket = this.items.find((item) => item.id === ticketId);
    if (ticket) ticket.status = "winner";
  }
  async markIssued(ticketId: string) {
    const ticket = this.items.find((item) => item.id === ticketId);
    if (ticket) ticket.status = "issued";
  }
  async markVerified() {}
}

class MemoryCustomers implements CustomerRepository {
  constructor(private readonly items: Customer[]) {}
  async findById(id: string) {
    return this.items.find((item) => item.id === id) ?? null;
  }
  async findByPhone() {
    return this.items[0] ?? null;
  }
  async findByCedula() {
    return this.items[0] ?? null;
  }
  async save() {}
  async list() {
    return this.items;
  }
}

class MemoryDraws implements DrawRepository {
  constructor(public draw: Draw) {}
  async findByRaffleId(raffleId: string) {
    return this.draw.raffleId === raffleId ? this.draw : null;
  }
  async findById(id: string) {
    return this.draw.id === id ? this.draw : null;
  }
  async save(draw: Draw) {
    this.draw = draw;
  }
}

function ticket(id: string, number: string, customerId: string): Ticket {
  return {
    id,
    publicId: `pub-${id}`,
    raffleId: "raffle-1",
    orderId: "order-1",
    customerId,
    number,
    status: "issued",
    createdAt: clock.now(),
  };
}

describe("RedrawWinner", () => {
  test("replaces a position and returns later tickets to issued", async () => {
    const raffles = new MemoryRaffles({
      id: "raffle-1",
      name: "Sorteo",
      kind: "paid",
      ticketPriceCents: 100,
      ticketsPerParticipant: 1,
      totalTickets: 3,
      winnerCount: 2,
      nextTicketNumber: 4,
      soldCount: 3,
      status: "drawing",
      salesStartAt: clock.now(),
      salesEndAt: clock.now(),
      drawAt: clock.now(),
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });
    const tickets = new MemoryTickets([
      ticket("t1", "0001", "c1"),
      ticket("t2", "0002", "c2"),
      ticket("t3", "0003", "c3"),
    ]);
    const customers = new MemoryCustomers([
      {
        id: "c1",
        phone: "1",
        cedula: "1",
        firstName: "Ana",
        lastName: "Uno",
        createdAt: clock.now(),
        updatedAt: clock.now(),
      },
      {
        id: "c2",
        phone: "2",
        cedula: "2",
        firstName: "Beto",
        lastName: "Dos",
        createdAt: clock.now(),
        updatedAt: clock.now(),
      },
      {
        id: "c3",
        phone: "3",
        cedula: "3",
        firstName: "Cata",
        lastName: "Tres",
        createdAt: clock.now(),
        updatedAt: clock.now(),
      },
    ]);
    const draws = new MemoryDraws({
      id: "draw-1",
      raffleId: "raffle-1",
      status: "committed",
      entries: ["0001", "0002", "0003"],
      entriesHash: "hash",
      commitHash: "commit",
      serverSeed: "server-seed",
      clientSeed: null,
      winners: [],
      redraws: [],
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });

    const drawNext = new DrawNextWinner(raffles, tickets, customers, draws, clock);
    await drawNext.execute({ raffleId: "raffle-1", clientSeed: "vivo" });
    await drawNext.execute({ raffleId: "raffle-1", clientSeed: "vivo" });
    const firstRound = draws.draw.winners.map((winner) => winner.ticketNumber);

    const redrawn = await new RedrawWinner(raffles, tickets, customers, draws, clock).execute({
      raffleId: "raffle-1",
      position: 1,
      clientSeed: "vivo",
    });

    expect(redrawn.winners).toHaveLength(1);
    expect(redrawn.redraws[0]).toBe(1);
    expect(tickets.items.filter((item) => item.status === "winner")).toHaveLength(1);
    expect(tickets.items.filter((item) => item.status === "issued")).toHaveLength(2);
    expect(firstRound).toHaveLength(2);
  });
});
