import { describe, expect, test } from "bun:test";
import { RegisterFreeEntry } from "@/modules/orders/application/register-free-entry";
import { IssueTickets } from "@/modules/tickets/application/issue-tickets";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Order } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Ticket } from "@/modules/tickets/domain/ticket";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";
import type { Clock } from "@/shared/domain/clock";
import { DomainError } from "@/shared/domain/errors";

const now = new Date("2026-12-21T17:00:00.000Z");
const clock: Clock = { now: () => now };

class MemoryCustomers implements CustomerRepository {
  constructor(private items: Customer[]) {}
  async findById(id: string) {
    return this.items.find((item) => item.id === id) ?? null;
  }
  async findByPhone(phone: string) {
    return this.items.find((item) => item.phone === phone) ?? null;
  }
  async findByCedula(cedula: string) {
    return this.items.find((item) => item.cedula === cedula) ?? null;
  }
  async save() {}
  async list() {
    return this.items;
  }
}

class MemoryOrders implements OrderRepository {
  items: Order[] = [];
  async findById(id: string) {
    return this.items.find((item) => item.id === id) ?? null;
  }
  async findOpenByPhone() {
    return null;
  }
  async findApprovedForRaffle(raffleId: string, customerId: string, phone: string) {
    return (
      this.items.find(
        (item) =>
          item.raffleId === raffleId &&
          item.status === "approved" &&
          (item.customerId === customerId || item.phone === phone),
      ) ?? null
    );
  }
  async list() {
    return this.items;
  }
  async listByStatus() {
    return this.items;
  }
  async save(order: Order) {
    this.items.push(order);
  }
  async transition() {
    return null;
  }
  async markReminder() {
    return null;
  }
}

class MemoryRaffles implements RaffleRepository {
  constructor(public raffle: Raffle) {}
  async findActive() {
    return this.raffle.status === "archived" ? null : this.raffle;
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
  async reserveTicketNumbers(_raffleId: string, quantity: number) {
    if (this.raffle.soldCount + quantity > this.raffle.totalTickets) return null;
    const start = this.raffle.nextTicketNumber;
    this.raffle.soldCount += quantity;
    this.raffle.nextTicketNumber += quantity;
    return start;
  }
}

class MemoryTickets implements TicketRepository {
  items: Ticket[] = [];
  async findByPublicId() {
    return null;
  }
  async findByNumber() {
    return null;
  }
  async listByRaffle(raffleId: string) {
    return this.items.filter((item) => item.raffleId === raffleId);
  }
  async listByOrder(orderId: string) {
    return this.items.filter((item) => item.orderId === orderId);
  }
  async list() {
    return this.items;
  }
  async saveMany(tickets: Ticket[]) {
    this.items.push(...tickets);
  }
  async markWinner() {}
  async markIssued() {}
  async markVerified() {}
}

const customer: Customer = {
  id: "customer-1",
  phone: "593999",
  cedula: "1710034065",
  firstName: "Ana",
  lastName: "Perez",
  createdAt: now,
  updatedAt: now,
};

const otherPhone: Customer = {
  ...customer,
  id: "customer-2",
  phone: "593888",
};

function raffle(overrides: Partial<Raffle> = {}): Raffle {
  return {
    id: "raffle-1",
    name: "Sorteo",
    kind: "free",
    ticketPriceCents: 0,
    ticketsPerParticipant: 2,
    totalTickets: 10,
    winnerCount: 1,
    nextTicketNumber: 1,
    soldCount: 0,
    status: "selling",
    salesStartAt: new Date("2026-12-21T12:00:00.000Z"),
    salesEndAt: new Date("2026-12-22T12:00:00.000Z"),
    drawAt: new Date("2026-12-23T01:00:00.000Z"),
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function register(
  raffles: MemoryRaffles,
  orders = new MemoryOrders(),
  tickets = new MemoryTickets(),
  customers: Customer[] = [customer],
) {
  return {
    orders,
    tickets,
    useCase: new RegisterFreeEntry(
      new MemoryCustomers(customers),
      raffles,
      orders,
      new IssueTickets(raffles, tickets, clock),
      clock,
    ),
  };
}

describe("RegisterFreeEntry", () => {
  test("issues the configured tickets for a free raffle", async () => {
    const raffles = new MemoryRaffles(raffle());
    const { useCase, tickets } = register(raffles);
    const result = await useCase.execute({ phone: customer.phone });
    expect(result.order.quantity).toBe(2);
    expect(result.order.amountCents).toBe(0);
    expect(result.order.status).toBe("approved");
    expect(result.tickets).toHaveLength(2);
    expect(tickets.items).toHaveLength(2);
  });

  test("blocks a second registration for the same phone", async () => {
    const raffles = new MemoryRaffles(raffle());
    const { useCase } = register(raffles);
    await useCase.execute({ phone: customer.phone });
    await expect(useCase.execute({ phone: customer.phone })).rejects.toMatchObject({
      code: "ALREADY_REGISTERED",
    });
  });

  test("blocks a second registration for the same cedula", async () => {
    const raffles = new MemoryRaffles(raffle());
    const orders = new MemoryOrders();
    const tickets = new MemoryTickets();
    const first = register(raffles, orders, tickets, [customer, otherPhone]);
    await first.useCase.execute({ phone: customer.phone });
    const second = register(raffles, orders, tickets, [customer, otherPhone]);
    await expect(second.useCase.execute({ phone: otherPhone.phone })).rejects.toMatchObject({
      code: "ALREADY_REGISTERED",
    });
  });

  test("rejects a paid raffle", async () => {
    const raffles = new MemoryRaffles(raffle({ kind: "paid", ticketPriceCents: 100, ticketsPerParticipant: 1 }));
    const { useCase } = register(raffles);
    await expect(useCase.execute({ phone: customer.phone })).rejects.toBeInstanceOf(DomainError);
  });

  test("rejects when there are not enough tickets left", async () => {
    const raffles = new MemoryRaffles(raffle({ soldCount: 9, nextTicketNumber: 10, ticketsPerParticipant: 2 }));
    const { useCase } = register(raffles);
    await expect(useCase.execute({ phone: customer.phone })).rejects.toMatchObject({ code: "SOLD_OUT" });
  });
});
