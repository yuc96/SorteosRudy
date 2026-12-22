import type { Db } from "mongodb";
import type { Ticket } from "@/modules/tickets/domain/ticket";
import type { TicketRepository } from "@/modules/tickets/domain/ports/ticket-repository";

export class MongoTicketRepository implements TicketRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Ticket>("tickets");
  }

  async findByPublicId(publicId: string): Promise<Ticket | null> {
    return this.collection().findOne({ publicId }, { projection: { _id: 0 } });
  }

  async findByNumber(raffleId: string, number: string): Promise<Ticket | null> {
    return this.collection().findOne({ raffleId, number }, { projection: { _id: 0 } });
  }

  async listByRaffle(raffleId: string): Promise<Ticket[]> {
    return this.collection().find({ raffleId }, { projection: { _id: 0 } }).sort({ number: 1 }).toArray();
  }

  async listByOrder(orderId: string): Promise<Ticket[]> {
    return this.collection().find({ orderId }, { projection: { _id: 0 } }).sort({ number: 1 }).toArray();
  }

  async list(): Promise<Ticket[]> {
    return this.collection().find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  async saveMany(tickets: Ticket[]): Promise<void> {
    if (tickets.length === 0) {
      return;
    }
    await this.collection().insertMany(tickets);
  }

  async markWinner(ticketId: string): Promise<void> {
    await this.collection().updateOne({ id: ticketId }, { $set: { status: "winner" } });
  }

  async markIssued(ticketId: string): Promise<void> {
    await this.collection().updateOne({ id: ticketId }, { $set: { status: "issued" } });
  }

  async markVerified(ticketId: string): Promise<void> {
    await this.collection().updateOne({ id: ticketId }, { $set: { status: "verified" } });
  }
}
