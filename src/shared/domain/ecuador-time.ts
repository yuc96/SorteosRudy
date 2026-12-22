const ECUADOR_OFFSET = "-05:00";

export function parseEcuadorDateTime(value: string): Date {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return new Date(Number.NaN);
  }
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  return new Date(`${withSeconds}${ECUADOR_OFFSET}`);
}

export function formatEcuadorDateTimeLocal(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${read("year")}-${read("month")}-${read("day")}T${read("hour")}:${read("minute")}`;
}

export function defaultRaffleSchedule(now: Date): {
  salesStartAt: Date;
  salesEndAt: Date;
  drawAt: Date;
} {
  return {
    salesStartAt: now,
    salesEndAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    drawAt: new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000),
  };
}

export function formatEcuadorDateTime(date: Date): string {
  return new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
