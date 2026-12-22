export type OrderStatus =
  | "awaiting_receipt"
  | "receipt_received"
  | "approved"
  | "rejected"
  | "cancelled";

export type ReminderStage = 0 | 1 | 2 | 3;

export type Order = {
  id: string;
  raffleId: string;
  customerId: string;
  phone: string;
  quantity: number;
  amountCents: number;
  status: OrderStatus;
  reminderStage: ReminderStage;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
};
