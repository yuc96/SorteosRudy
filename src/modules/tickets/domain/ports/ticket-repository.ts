import type { Ticket } from "@/modules/tickets/domain/ticket";

export interface TicketRepository {
  findByPublicId(publicId: string): Promise<Ticket | null>;
  findByNumber(raffleId: string, number: string): Promise<Ticket | null>;
  listByRaffle(raffleId: string): Promise<Ticket[]>;
  listByOrder(orderId: string): Promise<Ticket[]>;
  list(): Promise<Ticket[]>;
  saveMany(tickets: Ticket[]): Promise<void>;
  markWinner(ticketId: string): Promise<void>;
  markIssued(ticketId: string): Promise<void>;
  markVerified(ticketId: string): Promise<void>;
}
