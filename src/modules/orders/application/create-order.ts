import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Order } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import { isFreeRaffle, isSalesOpen, remainingTickets } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";

const ORDER_TTL_MS = 60 * 60 * 1000;

export class CreateOrder {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly raffles: RaffleRepository,
    private readonly orders: OrderRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { phone: string; quantity: number }): Promise<Order> {
    const customer = await this.customers.findByPhone(input.phone);
    if (!customer) {
      throw new DomainError("Primero debes registrarte.", "CUSTOMER_REQUIRED");
    }

    const raffle = await this.raffles.findActive();
    if (!raffle || !isSalesOpen(raffle, this.clock.now())) {
      throw new DomainError("No hay un sorteo abierto a la venta.", "RAFFLE_CLOSED");
    }

    if (isFreeRaffle(raffle)) {
      throw new DomainError("Este sorteo es gratuito. Debes registrarte, no comprar.", "FREE_RAFFLE");
    }

    if (!Number.isInteger(input.quantity) || input.quantity < 1) {
      throw new DomainError("La cantidad de boletos no es válida.", "INVALID_QUANTITY");
    }

    if (input.quantity > remainingTickets(raffle)) {
      throw new DomainError("No quedan suficientes boletos.", "SOLD_OUT");
    }

    const open = await this.orders.findOpenByPhone(input.phone);
    if (open) {
      throw new DomainError("Ya tienes una compra pendiente.", "ORDER_OPEN");
    }

    const now = this.clock.now();
    const order: Order = {
      id: createId(),
      raffleId: raffle.id,
      customerId: customer.id,
      phone: customer.phone,
      quantity: input.quantity,
      amountCents: input.quantity * raffle.ticketPriceCents,
      status: "awaiting_receipt",
      reminderStage: 0,
      expiresAt: new Date(now.getTime() + ORDER_TTL_MS),
      createdAt: now,
      updatedAt: now,
    };

    await this.orders.save(order);
    return order;
  }
}
