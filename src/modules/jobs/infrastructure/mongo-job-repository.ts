import type { Db } from "mongodb";
import type { Job } from "@/modules/jobs/domain/job";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";

export class MongoJobRepository implements JobRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<Job>("jobs");
  }

  async enqueue(job: Job): Promise<void> {
    await this.collection().insertOne(job);
  }

  async claimDue(now: Date, lockMs: number): Promise<Job | null> {
    const stale = new Date(now.getTime() - lockMs);
    return this.collection().findOneAndUpdate(
      {
        doneAt: null,
        runAt: { $lte: now },
        $or: [{ lockedAt: null }, { lockedAt: { $lte: stale } }],
      },
      { $set: { lockedAt: now } },
      { sort: { runAt: 1 }, returnDocument: "after", projection: { _id: 0 } },
    );
  }

  async complete(id: string, doneAt: Date): Promise<void> {
    await this.collection().updateOne({ id }, { $set: { doneAt, lockedAt: null } });
  }

  async cancelForOrder(orderId: string, doneAt: Date): Promise<void> {
    await this.collection().updateMany(
      { orderId, doneAt: null },
      { $set: { doneAt, lockedAt: null } },
    );
  }
}
