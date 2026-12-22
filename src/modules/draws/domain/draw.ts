export type DrawStatus = "committed" | "revealed" | "completed";

export type DrawWinner = {
  position: number;
  ticketId: string;
  ticketNumber: string;
  publicId: string;
  customerName: string;
  drawnAt: Date;
};

export type Draw = {
  id: string;
  raffleId: string;
  status: DrawStatus;
  entries: string[];
  entriesHash: string;
  commitHash: string;
  serverSeed: string | null;
  clientSeed: string | null;
  winners: DrawWinner[];
  redraws: number[];
  createdAt: Date;
  updatedAt: Date;
};

export function redrawAttempt(draw: Draw, position: number): number {
  return draw.redraws?.[position - 1] ?? 0;
}
