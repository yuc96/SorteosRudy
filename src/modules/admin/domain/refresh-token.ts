export type RefreshTokenRecord = {
  id: string;
  adminId: string;
  tokenHash: string;
  sessionExpiresAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
};
