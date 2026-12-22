export type AuditLog = {
  id: string;
  actorId: string | null;
  action: string;
  detail: string;
  ip: string | null;
  createdAt: Date;
};
