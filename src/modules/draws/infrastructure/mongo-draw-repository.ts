import type { Db } from "mongodb";
import type { Draw } from "@/modules/draws/domain/draw";
import type { DrawRepository } from "@/modules/draws/domain/ports/draw-repository";

function mapDraw(doc: Draw): Draw {
  return {
    ...doc,
    redraws: doc.redraws ?? [],
    createdAt: new Date(doc.createdAt),
    updatedAt: new Date(doc.updatedAt),
    winners: doc.winners.map((winner) => ({
      ...winner,
      drawnAt: new Date(winner.drawnAt),
    })),
  };
}

export class MongoDrawRepository implements DrawRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Draw>("draws");
  }

  async findByRaffleId(raffleId: string): Promise<Draw | null> {
    const doc = await this.collection().findOne({ raffleId }, { projection: { _id: 0 } });
    return doc ? mapDraw(doc) : null;
  }

  async findById(id: string): Promise<Draw | null> {
    const doc = await this.collection().findOne({ id }, { projection: { _id: 0 } });
    return doc ? mapDraw(doc) : null;
  }

  async save(draw: Draw): Promise<void> {
    await this.collection().updateOne({ id: draw.id }, { $set: draw }, { upsert: true });
  }
}
