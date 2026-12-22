import type { Receipt } from "@/modules/payments/domain/receipt";

export interface ReceiptRepository {
  findById(id: string): Promise<Receipt | null>;
  findByOrderId(orderId: string): Promise<Receipt | null>;
  list(): Promise<Receipt[]>;
  save(receipt: Receipt): Promise<void>;
}
