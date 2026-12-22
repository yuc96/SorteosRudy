import type { RefreshTokenRecord } from "@/modules/admin/domain/refresh-token";

export interface RefreshTokenRepository {
  findById(id: string): Promise<RefreshTokenRecord | null>;
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  save(record: RefreshTokenRecord): Promise<void>;
  revoke(id: string, revokedAt: Date): Promise<void>;
  revokeAllForAdmin(adminId: string, revokedAt: Date): Promise<void>;
}
