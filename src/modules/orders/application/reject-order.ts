import { DomainError } from "@/shared/domain/errors";
import type { Clock } from "@/shared/domain/clock";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";

export class RejectOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly jobs: JobRepository,
    private readonly clock: Clock,
  ) {}

  async execute(orderId: string): Promise<void> {
    const rejected = await this.orders.transition(orderId, "receipt_received", "rejected");
    if (!rejected) {
      throw new DomainError("El pedido no está en revisión.", "ORDER_NOT_READY");
    }
    await this.jobs.cancelForOrder(orderId, this.clock.now());
  }
}
