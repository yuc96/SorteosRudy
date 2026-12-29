import type { Order, OrderStatus, ReminderStage } from "@/modules/orders/domain/order";

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  findOpenByPhone(phone: string): Promise<Order | null>;
  findApprovedForRaffle(raffleId: string, customerId: string, phone: string): Promise<Order | null>;
  list(): Promise<Order[]>;
  listByStatus(status: OrderStatus): Promise<Order[]>;
  save(order: Order): Promise<void>;
  transition(
    id: string,
    from: OrderStatus,
    to: OrderStatus,
    patch?: Partial<Order>,
  ): Promise<Order | null>;
  markReminder(id: string, fromStage: ReminderStage, toStage: ReminderStage): Promise<Order | null>;
}
