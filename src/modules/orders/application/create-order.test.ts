import { describe, expect, test } from "bun:test";
import { CreateOrder } from "@/modules/orders/application/create-order";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Order } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Clock } from "@/shared/domain/clock";
import { DomainError } from "@/shared/domain/errors";

const now = new Date("2026-12-21T17:00:00.000Z");
const clock: Clock = { now: () => now };

class MemoryCustomers implements CustomerRepository {
  constructor(private readonly customer: Customer) {}
  async findById(id: string) {
    return this.customer.id === id ? this.customer : null;
  }
  async findByPhone(phone: string) {
    return this.customer.phone === phone ? this.customer : null;
  }
  async findByCedula() {
    return this.customer;
  }
  async save() {}
  async list() {
    return [this.customer];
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
  async findApprovedForRaffle() {
    return null;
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
  constructor(private raffle: Raffle) {}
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
  async reserveTicketNumbers() {
    return null;
  }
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

function raffle(overrides: Partial<Raffle> = {}): Raffle {
  return {
    id: "raffle-1",
    name: "Sorteo",
    kind: "paid",
    ticketPriceCents: 100,
    ticketsPerParticipant: 1,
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

describe("CreateOrder", () => {
  test("creates an order inside the sales window", async () => {
    const orders = new MemoryOrders();
    const order = await new CreateOrder(
      new MemoryCustomers(customer),
      new MemoryRaffles(raffle()),
      orders,
      clock,
    ).execute({ phone: customer.phone, quantity: 1 });
    expect(order.quantity).toBe(1);
  });

  test("rejects a sale outside the sales window", async () => {
    await expect(
      new CreateOrder(
        new MemoryCustomers(customer),
        new MemoryRaffles(
          raffle({
            salesStartAt: new Date("2026-12-22T12:00:00.000Z"),
            salesEndAt: new Date("2026-12-23T12:00:00.000Z"),
          }),
        ),
        new MemoryOrders(),
        clock,
      ).execute({ phone: customer.phone, quantity: 1 }),
    ).rejects.toBeInstanceOf(DomainError);
  });

  test("rejects a paid order on a free raffle", async () => {
    await expect(
      new CreateOrder(
        new MemoryCustomers(customer),
        new MemoryRaffles(raffle({ kind: "free", ticketPriceCents: 0 })),
        new MemoryOrders(),
        clock,
      ).execute({ phone: customer.phone, quantity: 1 }),
    ).rejects.toBeInstanceOf(DomainError);
  });
});
