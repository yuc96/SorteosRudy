import type { Db } from "mongodb";
import type { AdminUser } from "@/modules/admin/domain/admin-user";
import type { AdminRepository } from "@/modules/admin/domain/ports/admin-repository";

export class MongoAdminRepository implements AdminRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<AdminUser>("admins");
  }

  async findByUsername(username: string): Promise<AdminUser | null> {
    return this.collection().findOne({ username }, { projection: { _id: 0 } });
  }

  async findById(id: string): Promise<AdminUser | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async save(admin: AdminUser): Promise<void> {
    await this.collection().updateOne({ id: admin.id }, { $set: admin }, { upsert: true });
  }
}
