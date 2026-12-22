import type { AuditLog } from "@/modules/admin/domain/audit-log";

export interface AuditLogRepository {
  append(entry: AuditLog): Promise<void>;
}
