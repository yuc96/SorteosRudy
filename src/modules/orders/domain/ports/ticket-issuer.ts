import type { Order } from "@/modules/orders/domain/order";
import type { Ticket } from "@/modules/tickets/domain/ticket";

export interface TicketIssuer {
  execute(order: Order): Promise<Ticket[]>;
}
