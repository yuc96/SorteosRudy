import { describe, expect, test } from "bun:test";
import { ApproveOrder } from "@/modules/orders/application/approve-order";
import { IssueTickets } from "@/modules/tickets/application/issue-tickets";
import type { Clock } from "@/shared/domain/clock";
import type { Job } from "@/modules/jobs/domain/job";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";
import type { Order, OrderStatus, ReminderStage } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Ticket } from "@/modules/tickets/domain/ticket";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

const clock: Clock = { now: () => new Date("2026-12-21T12:00:00.000Z") };

class MemoryOrders implements OrderRepository {
  constructor(private readonly items: Order[]) {}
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
  async listByStatus(status: OrderStatus) {
    return this.items.filter((item) => item.status === status);
  }
  async save(order: Order) {
    const index = this.items.findIndex((item) => item.id === order.id);
    if (index >= 0) this.items[index] = order;
    else this.items.push(order);
  }
  async transition(id: string, from: OrderStatus, to: OrderStatus) {
    const order = this.items.find((item) => item.id === id && item.status === from);
    if (!order) return null;
    order.status = to;
    return { ...order };
  }
  async markReminder(id: string, fromStage: ReminderStage, toStage: ReminderStage) {
    const order = this.items.find((item) => item.id === id && item.reminderStage === fromStage);
    if (!order) return null;
    order.reminderStage = toStage;
    return { ...order };
  }
}

class MemoryJobs implements JobRepository {
  cancelled: string[] = [];
  async enqueue(job: Job) {
    void job;
  }
  async claimDue() {
    return null;
  }
  async complete() {}
  async cancelForOrder(orderId: string) {
    this.cancelled.push(orderId);
  }
}

class MemoryRaffles implements RaffleRepository {
  constructor(private raffle: Raffle) {}
  async findActive() {
    return this.raffle;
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
  async findByPublicId(publicId: string) {
    return this.items.find((item) => item.publicId === publicId) ?? null;
  }
  async findByNumber(raffleId: string, number: string) {
    return this.items.find((item) => item.raffleId === raffleId && item.number === number) ?? null;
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
  async markWinner(ticketId: string) {
    const ticket = this.items.find((item) => item.id === ticketId);
    if (ticket) ticket.status = "winner";
  }
  async markIssued(ticketId: string) {
    const ticket = this.items.find((item) => item.id === ticketId);
    if (ticket) ticket.status = "issued";
  }
  async markVerified(ticketId: string) {
    const ticket = this.items.find((item) => item.id === ticketId);
    if (ticket) ticket.status = "verified";
  }
}

function sampleOrder(): Order {
  return {
    id: "order-1",
    raffleId: "raffle-1",
    customerId: "customer-1",
    phone: "593999",
    quantity: 2,
    amountCents: 200,
    status: "receipt_received",
    reminderStage: 0,
    expiresAt: clock.now(),
    createdAt: clock.now(),
    updatedAt: clock.now(),
  };
}

describe("ApproveOrder", () => {
  test("issues tickets once and stays idempotent", async () => {
    const orders = new MemoryOrders([sampleOrder()]);
    const jobs = new MemoryJobs();
    const raffles = new MemoryRaffles({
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
      salesStartAt: new Date("2026-12-01T00:00:00.000Z"),
      salesEndAt: new Date("2026-12-31T23:59:00.000Z"),
      drawAt: new Date("2026-12-31T23:59:00.000Z"),
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });
    const tickets = new MemoryTickets();
    const approve = new ApproveOrder(orders, jobs, new IssueTickets(raffles, tickets, clock), clock);

    const first = await approve.execute("order-1");
    const second = await approve.execute("order-1");

    expect(first.tickets.map((ticket) => ticket.number)).toEqual(["0001", "0002"]);
    expect(second.tickets.map((ticket) => ticket.id)).toEqual(first.tickets.map((ticket) => ticket.id));
    expect(tickets.items).toHaveLength(2);
    expect((await raffles.findActive())?.soldCount).toBe(2);
  });
});

