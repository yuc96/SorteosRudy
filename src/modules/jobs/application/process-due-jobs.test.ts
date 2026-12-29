import { describe, expect, test } from "bun:test";
import { ProcessDueJobs } from "@/modules/jobs/application/process-due-jobs";
import { FakeMessagingAdapter } from "@/modules/messaging/infrastructure/fake-messaging-adapter";
import type { Clock } from "@/shared/domain/clock";
import type { Job } from "@/modules/jobs/domain/job";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";
import type { Order, OrderStatus, ReminderStage } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";

const now = new Date("2026-12-21T12:02:00.000Z");
const clock: Clock = { now: () => now };

class MemoryJobs implements JobRepository {
  constructor(private jobs: Job[]) {}
  async enqueue(job: Job) {
    this.jobs.push(job);
  }
  async claimDue() {
    const job = this.jobs.find((item) => !item.doneAt && item.runAt <= now);
    if (!job) return null;
    job.lockedAt = now;
    return { ...job };
  }
  async complete(id: string, doneAt: Date) {
    const job = this.jobs.find((item) => item.id === id);
    if (job) job.doneAt = doneAt;
  }
  async cancelForOrder(orderId: string, doneAt: Date) {
    for (const job of this.jobs) {
      if (job.orderId === orderId && !job.doneAt) job.doneAt = doneAt;
    }
  }
}

class MemoryOrders implements OrderRepository {
  constructor(private order: Order) {}
  async findById(id: string) {
    return this.order.id === id ? this.order : null;
  }
  async findOpenByPhone() {
    return this.order;
  }
  async findApprovedForRaffle() {
    return null;
  }
  async list() {
    return [this.order];
  }
  async listByStatus(status: OrderStatus) {
    return this.order.status === status ? [this.order] : [];
  }
  async save(order: Order) {
    this.order = order;
  }
  async transition(id: string, from: OrderStatus, to: OrderStatus) {
    if (this.order.id !== id || this.order.status !== from) return null;
    this.order = { ...this.order, status: to };
    return this.order;
  }
  async markReminder(id: string, fromStage: ReminderStage, toStage: ReminderStage) {
    if (this.order.id !== id || this.order.reminderStage !== fromStage) return null;
    this.order = { ...this.order, reminderStage: toStage };
    return this.order;
  }
}

function order(status: Order["status"]): Order {
  return {
    id: "order-1",
    raffleId: "raffle-1",
    customerId: "customer-1",
    phone: "593999",
    quantity: 2,
    amountCents: 200,
    status,
    reminderStage: 0,
    expiresAt: new Date("2026-12-21T13:00:00.000Z"),
    createdAt: new Date("2026-12-21T12:00:00.000Z"),
    updatedAt: new Date("2026-12-21T12:00:00.000Z"),
  };
}

describe("ProcessDueJobs", () => {
  test("sends a reminder while the order still waits for a receipt", async () => {
    const messaging = new FakeMessagingAdapter();
    const jobs = new MemoryJobs([
      {
        id: "job-1",
        type: "reminder",
        orderId: "order-1",
        runAt: new Date("2026-12-21T12:01:00.000Z"),
        lockedAt: null,
        doneAt: null,
        createdAt: new Date("2026-12-21T12:00:00.000Z"),
      },
    ]);

    await new ProcessDueJobs(jobs, new MemoryOrders(order("awaiting_receipt")), messaging, clock).execute();
    expect(messaging.sent).toHaveLength(1);
  });

  test("does not remind when the receipt already arrived", async () => {
    const messaging = new FakeMessagingAdapter();
    const jobs = new MemoryJobs([
      {
        id: "job-1",
        type: "reminder",
        orderId: "order-1",
        runAt: new Date("2026-12-21T12:01:00.000Z"),
        lockedAt: null,
        doneAt: null,
        createdAt: new Date("2026-12-21T12:00:00.000Z"),
      },
    ]);

    await new ProcessDueJobs(jobs, new MemoryOrders(order("receipt_received")), messaging, clock).execute();
    expect(messaging.sent).toHaveLength(0);
  });
});
