import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import type { Order } from "@/modules/orders/domain/order";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";

export class ScheduleOrderJobs {
  constructor(
    private readonly jobs: JobRepository,
    private readonly clock: Clock,
  ) {}

  async execute(order: Order): Promise<void> {
    const now = this.clock.now();
    const reminderAt = [
      new Date(order.createdAt.getTime() + 60_000),
      new Date(order.createdAt.getTime() + 5 * 60_000),
      new Date(order.createdAt.getTime() + 15 * 60_000),
    ];

    for (const runAt of reminderAt) {
      await this.jobs.enqueue({
        id: createId(),
        type: "reminder",
        orderId: order.id,
        runAt,
        lockedAt: null,
        doneAt: null,
        createdAt: now,
      });
    }

    await this.jobs.enqueue({
      id: createId(),
      type: "expire_order",
      orderId: order.id,
      runAt: order.expiresAt,
      lockedAt: null,
      doneAt: null,
      createdAt: now,
    });
  }
}
