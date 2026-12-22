import type { Clock } from "@/shared/domain/clock";
import { formatMoney } from "@/shared/domain/money";
import type { MessagingPort } from "@/modules/messaging/domain/ports/messaging-port";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";

export class ProcessDueJobs {
  constructor(
    private readonly jobs: JobRepository,
    private readonly orders: OrderRepository,
    private readonly messaging: MessagingPort,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    let processed = 0;

    while (processed < 20) {
      const job = await this.jobs.claimDue(this.clock.now(), 30_000);
      if (!job) {
        break;
      }

      const order = await this.orders.findById(job.orderId);
      if (!order || order.status !== "awaiting_receipt") {
        await this.jobs.complete(job.id, this.clock.now());
        processed += 1;
        continue;
      }

      if (job.type === "reminder") {
        const nextStage = (order.reminderStage + 1) as 1 | 2 | 3;
        const updated = await this.orders.markReminder(order.id, order.reminderStage, nextStage);
        if (updated) {
          const body =
            nextStage < 3
              ? "⏰ Recuerda enviar el comprobante de tu transferencia para no perder los boletos."
              : `Tienes ${order.quantity} boleto(s) comprados. Debes transferir ${formatMoney(order.amountCents)}. Si no transfieres en 1 hora, tu compra se cancelará.`;
          await this.messaging.sendText(order.phone, body);
        }
      }

      if (job.type === "expire_order") {
        const cancelled = await this.orders.transition(order.id, "awaiting_receipt", "cancelled");
        if (cancelled) {
          await this.messaging.sendText(
            order.phone,
            "Tu compra se canceló porque no recibimos el comprobante a tiempo.",
          );
        }
      }

      await this.jobs.complete(job.id, this.clock.now());
      processed += 1;
    }

    return processed;
  }
}
