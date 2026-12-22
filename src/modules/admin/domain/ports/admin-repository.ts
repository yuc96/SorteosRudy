import type { AdminUser } from "@/modules/admin/domain/admin-user";

export interface AdminRepository {
  findByUsername(username: string): Promise<AdminUser | null>;
  findById(id: string): Promise<AdminUser | null>;
  save(admin: AdminUser): Promise<void>;
}
