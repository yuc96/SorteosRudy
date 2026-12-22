import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import { customerFullName } from "@/modules/customers/domain/customer";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

export type TicketVerification = {
  valid: boolean;
  number?: string;
  status?: string;
  customerName?: string;
  winner: boolean;
};

export class VerifyTicket {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly customers: CustomerRepository,
  ) {}

  async execute(publicId: string): Promise<TicketVerification> {
    const ticket = await this.tickets.findByPublicId(publicId.trim());
    if (!ticket) {
      return { valid: false, winner: false };
    }

    const customer = await this.customers.findById(ticket.customerId);
    if (ticket.status === "winner") {
      await this.tickets.markVerified(ticket.id);
    }

    return {
      valid: true,
      number: ticket.number,
      status: ticket.status === "winner" ? "verified" : ticket.status,
      customerName: customer ? customerFullName(customer) : undefined,
      winner: ticket.status === "winner" || ticket.status === "verified",
    };
  }
}
