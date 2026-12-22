import type { Db } from "mongodb";
import type { InboundMessageRepository } from "@/modules/messaging/domain/ports/inbound-message-repository";

export class MongoInboundMessageRepository implements InboundMessageRepository {
  constructor(private readonly db: Db) {}

  async remember(providerMessageId: string, receivedAt: Date): Promise<boolean> {
    try {
      await this.db.collection("inboundMessages").insertOne({
        providerMessageId,
        receivedAt,
      });
      return true;
    } catch {
      return false;
    }
  }
}
