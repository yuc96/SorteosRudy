import type { Raffle } from "@/modules/raffles/domain/raffle";

export interface RaffleRepository {
  findActive(): Promise<Raffle | null>;
  findById(id: string): Promise<Raffle | null>;
  listArchived(): Promise<Raffle[]>;
  save(raffle: Raffle): Promise<void>;
  reserveTicketNumbers(raffleId: string, quantity: number): Promise<number | null>;
}
