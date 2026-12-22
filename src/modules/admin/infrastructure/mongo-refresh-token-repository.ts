import type { Db } from "mongodb";
import type { RefreshTokenRecord } from "@/modules/admin/domain/refresh-token";
import type { RefreshTokenRepository } from "@/modules/admin/domain/ports/refresh-token-repository";

export class MongoRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<RefreshTokenRecord>("refreshTokens");
  }

  async findById(id: string): Promise<RefreshTokenRecord | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.collection().findOne({ tokenHash }, { projection: { _id: 0 } });
  }

  async save(record: RefreshTokenRecord): Promise<void> {
    await this.collection().updateOne({ id: record.id }, { $set: record }, { upsert: true });
  }

  async revoke(id: string, revokedAt: Date): Promise<void> {
    await this.collection().updateOne({ id }, { $set: { revokedAt } });
  }

  async revokeAllForAdmin(adminId: string, revokedAt: Date): Promise<void> {
    await this.collection().updateMany(
      { adminId, revokedAt: null },
      { $set: { revokedAt } },
    );
  }
}
