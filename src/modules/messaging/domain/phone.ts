export function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

export function parseEcuadorMobile(value: string): string | null {
  const digits = normalizePhone(value);
  if (/^09\d{8}$/.test(digits)) {
    return `593${digits.slice(1)}`;
  }
  if (/^5939\d{8}$/.test(digits)) {
    return digits;
  }
  return null;
}
