import type { Job } from "@/modules/jobs/domain/job";

export interface JobRepository {
  enqueue(job: Job): Promise<void>;
  claimDue(now: Date, lockMs: number): Promise<Job | null>;
  complete(id: string, doneAt: Date): Promise<void>;
  cancelForOrder(orderId: string, doneAt: Date): Promise<void>;
}
