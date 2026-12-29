import type { Db } from "mongodb";
import type { Order, OrderStatus, ReminderStage } from "@/modules/orders/domain/order";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";

export class MongoOrderRepository implements OrderRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Order>("orders");
  }

  async findById(id: string): Promise<Order | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async findOpenByPhone(phone: string): Promise<Order | null> {
    return this.collection().findOne(
      {
        phone,
        status: { $in: ["awaiting_receipt", "receipt_received"] },
      },
      { projection: { _id: 0 } },
    );
  }

  async findApprovedForRaffle(raffleId: string, customerId: string, phone: string): Promise<Order | null> {
    return this.collection().findOne(
      {
        raffleId,
        status: "approved",
        $or: [{ customerId }, { phone }],
      },
      { projection: { _id: 0 } },
    );
  }

  async list(): Promise<Order[]> {
    return this.collection().find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  async listByStatus(status: OrderStatus): Promise<Order[]> {
    return this.collection().find({ status }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  async save(order: Order): Promise<void> {
    await this.collection().updateOne({ id: order.id }, { $set: order }, { upsert: true });
  }

  async transition(
    id: string,
    from: OrderStatus,
    to: OrderStatus,
    patch: Partial<Order> = {},
  ): Promise<Order | null> {
    return this.collection().findOneAndUpdate(
      { id, status: from },
      { $set: { ...patch, status: to, updatedAt: new Date() } },
      { returnDocument: "after", projection: { _id: 0 } },
    );
  }

  async markReminder(
    id: string,
    fromStage: ReminderStage,
    toStage: ReminderStage,
  ): Promise<Order | null> {
    return this.collection().findOneAndUpdate(
      { id, status: "awaiting_receipt", reminderStage: fromStage },
      { $set: { reminderStage: toStage, updatedAt: new Date() } },
      { returnDocument: "after", projection: { _id: 0 } },
    );
  }
}
