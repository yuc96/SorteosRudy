import { DomainError } from "@/shared/domain/errors";
import type { Clock } from "@/shared/domain/clock";
import type { Order } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";
import type { TicketIssuer } from "@/modules/orders/domain/ports/ticket-issuer";
import type { Ticket } from "@/modules/tickets/domain/ticket";

export class ApproveOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly jobs: JobRepository,
    private readonly issueTickets: TicketIssuer,
    private readonly clock: Clock,
  ) {}

  async execute(orderId: string): Promise<{ order: Order; tickets: Ticket[] }> {
    const current = await this.orders.findById(orderId);
    if (!current) {
      throw new DomainError("Pedido no encontrado.", "ORDER_NOT_FOUND");
    }

    if (current.status === "approved") {
      const tickets = await this.issueTickets.execute(current);
      return { order: current, tickets };
    }

    const approved = await this.orders.transition(orderId, "receipt_received", "approved");
    if (!approved) {
      throw new DomainError("El pedido no está listo para aprobar.", "ORDER_NOT_READY");
    }

    const tickets = await this.issueTickets.execute(approved);
    await this.jobs.cancelForOrder(orderId, this.clock.now());
    return { order: approved, tickets };
  }
}
