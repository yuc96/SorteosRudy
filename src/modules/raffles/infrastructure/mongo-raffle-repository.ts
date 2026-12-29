import type { Db } from "mongodb";
import type { Raffle } from "@/modules/raffles/domain/raffle";
import type { RaffleRepository } from "@/modules/raffles/domain/ports/raffle-repository";

function mapRaffle(doc: Raffle): Raffle {
  return {
    ...doc,
    kind: doc.kind === "free" ? "free" : "paid",
    ticketsPerParticipant:
      doc.ticketsPerParticipant && doc.ticketsPerParticipant >= 1 ? doc.ticketsPerParticipant : 1,
    salesStartAt: doc.salesStartAt ? new Date(doc.salesStartAt) : new Date(doc.createdAt),
    salesEndAt: doc.salesEndAt ? new Date(doc.salesEndAt) : new Date("2099-12-31T23:59:00.000Z"),
    drawAt: doc.drawAt ? new Date(doc.drawAt) : new Date(doc.updatedAt),
    createdAt: new Date(doc.createdAt),
    updatedAt: new Date(doc.updatedAt),
  };
}

export class MongoRaffleRepository implements RaffleRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Raffle>("raffles");
  }

  async findActive(): Promise<Raffle | null> {
    const doc = await this.collection().findOne(
      { status: { $in: ["draft", "selling", "closed", "drawing", "completed"] } },
      { sort: { createdAt: -1 }, projection: { _id: 0 } },
    );
    return doc ? mapRaffle(doc) : null;
  }

  async findById(id: string): Promise<Raffle | null> {
    const doc = await this.collection().findOne({ id }, { projection: { _id: 0 } });
    return doc ? mapRaffle(doc) : null;
  }

  async listArchived(): Promise<Raffle[]> {
    const docs = await this.collection()
      .find({ status: "archived" }, { projection: { _id: 0 } })
      .sort({ updatedAt: -1 })
      .toArray();
    return docs.map(mapRaffle);
  }

  async save(raffle: Raffle): Promise<void> {
    await this.collection().updateOne({ id: raffle.id }, { $set: raffle }, { upsert: true });
  }

  async reserveTicketNumbers(raffleId: string, quantity: number): Promise<number | null> {
    const now = new Date();
    const updated = await this.collection().findOneAndUpdate(
      {
        id: raffleId,
        status: "selling",
        $and: [
          {
            $or: [{ salesStartAt: { $exists: false } }, { salesStartAt: { $lte: now } }],
          },
          {
            $or: [{ salesEndAt: { $exists: false } }, { salesEndAt: { $gte: now } }],
          },
        ],
        $expr: { $lte: [{ $add: ["$soldCount", quantity] }, "$totalTickets"] },
      },
      {
        $inc: { soldCount: quantity, nextTicketNumber: quantity },
        $set: { updatedAt: now },
      },
      { returnDocument: "before", projection: { _id: 0 } },
    );

    return updated?.nextTicketNumber ?? null;
  }
}
