export type JobType = "reminder" | "expire_order";

export type Job = {
  id: string;
  type: JobType;
  orderId: string;
  runAt: Date;
  lockedAt: Date | null;
  doneAt: Date | null;
  createdAt: Date;
};
