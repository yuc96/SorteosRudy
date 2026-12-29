export function publicRaffleTitle(name: string | null | undefined): string {
  const cleaned = (name ?? "")
    .replace(/\bgratis\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "Sorteo";
  }

  if (/^sorteos?\b/i.test(cleaned)) {
    return cleaned.replace(/^sorteos\b/i, "Sorteo");
  }

  return `Sorteo ${cleaned}`;
}
