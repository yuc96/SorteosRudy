export type TicketPdfPage = {
  ticketNumber: string;
  verifyUrl: string;
};

export type TicketPdfInput = {
  raffleName: string;
  tickets: TicketPdfPage[];
};

export interface TicketPdfRenderer {
  render(input: TicketPdfInput): Promise<Uint8Array>;
}
