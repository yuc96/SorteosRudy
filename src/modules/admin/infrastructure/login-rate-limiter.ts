type Attempt = { count: number; lockedUntil: number };

const attempts = new Map<string, Attempt>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function assertLoginAllowed(key: string, now = Date.now()): void {
  const current = attempts.get(key);
  if (current && current.lockedUntil > now) {
    throw new Error("Demasiados intentos. Espera unos minutos.");
  }
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  const current = attempts.get(key) ?? { count: 0, lockedUntil: 0 };
  const count = current.count + 1;
  attempts.set(key, {
    count,
    lockedUntil: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0,
  });
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}
