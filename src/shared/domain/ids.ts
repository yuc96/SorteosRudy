export function createId(): string {
  return crypto.randomUUID();
}

export function createPublicId(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

export function padTicketNumber(value: number, totalTickets: number): string {
  const width = Math.max(4, String(totalTickets).length);
  return String(value).padStart(width, "0");
}
