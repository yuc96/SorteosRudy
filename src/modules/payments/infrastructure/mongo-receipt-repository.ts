import type { Db } from "mongodb";
import type { Receipt } from "@/modules/payments/domain/receipt";
import type { ReceiptRepository } from "@/modules/payments/domain/ports/receipt-repository";

export class MongoReceiptRepository implements ReceiptRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Receipt>("receipts");
  }

  async findById(id: string): Promise<Receipt | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async findByOrderId(orderId: string): Promise<Receipt | null> {
    return this.collection().findOne({ orderId }, { projection: { _id: 0 } });
  }

  async list(): Promise<Receipt[]> {
    return this.collection().find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  async save(receipt: Receipt): Promise<void> {
    await this.collection().updateOne({ id: receipt.id }, { $set: receipt }, { upsert: true });
  }
}
