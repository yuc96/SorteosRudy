export type TicketStatus = "issued" | "winner" | "verified";

export type Ticket = {
  id: string;
  publicId: string;
  raffleId: string;
  orderId: string;
  customerId: string;
  number: string;
  status: TicketStatus;
  createdAt: Date;
};
