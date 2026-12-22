import type { Db } from "mongodb";
import type { AuditLog } from "@/modules/admin/domain/audit-log";
import type { AuditLogRepository } from "@/modules/admin/domain/ports/audit-log-repository";

export class MongoAuditLogRepository implements AuditLogRepository {
  constructor(private readonly db: Db) {}

  async append(entry: AuditLog): Promise<void> {
    await this.db.collection<AuditLog>("auditLogs").insertOne(entry);
  }
}
