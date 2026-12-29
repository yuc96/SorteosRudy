import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Order } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { TicketIssuer } from "@/modules/orders/domain/ports/ticket-issuer";
import {
  isFreeRaffle,
  isSalesOpen,
  raffleTicketsPerParticipant,
  remainingTickets,
} from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";
import type { Ticket } from "@/modules/tickets/domain/ticket";

export class RegisterFreeEntry {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly raffles: RaffleRepository,
    private readonly orders: OrderRepository,
    private readonly issueTickets: TicketIssuer,
    private readonly clock: Clock,
  ) {}

  async execute(input: { phone: string }): Promise<{ order: Order; tickets: Ticket[] }> {
    const customer = await this.customers.findByPhone(input.phone);
    if (!customer) {
      throw new DomainError("Primero debes registrarte.", "CUSTOMER_REQUIRED");
    }

    const raffle = await this.raffles.findActive();
    if (!raffle || !isSalesOpen(raffle, this.clock.now())) {
      throw new DomainError("El registro ya cerró.", "RAFFLE_CLOSED");
    }

    if (!isFreeRaffle(raffle)) {
      throw new DomainError("Este sorteo no es gratuito.", "PAID_RAFFLE");
    }

    const existing = await this.orders.findApprovedForRaffle(raffle.id, customer.id, customer.phone);
    if (existing) {
      throw new DomainError("Esta cédula o este WhatsApp ya tiene boletos en este sorteo.", "ALREADY_REGISTERED");
    }

    const byCedula = await this.customers.findByCedula(customer.cedula);
    if (byCedula && byCedula.id !== customer.id) {
      const taken = await this.orders.findApprovedForRaffle(raffle.id, byCedula.id, byCedula.phone);
      if (taken) {
        throw new DomainError("Esta cédula o este WhatsApp ya tiene boletos en este sorteo.", "ALREADY_REGISTERED");
      }
    }

    const quantity = raffleTicketsPerParticipant(raffle);
    if (quantity > remainingTickets(raffle)) {
      throw new DomainError("Ya no quedan boletos.", "SOLD_OUT");
    }

    const now = this.clock.now();
    const order: Order = {
      id: createId(),
      raffleId: raffle.id,
      customerId: customer.id,
      phone: customer.phone,
      quantity,
      amountCents: 0,
      status: "approved",
      reminderStage: 0,
      expiresAt: now,
      createdAt: now,
      updatedAt: now,
    };

    await this.orders.save(order);
    const tickets = await this.issueTickets.execute(order);
    return { order, tickets };
  }
}
