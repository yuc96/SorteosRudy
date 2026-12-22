import { ConfigurationError } from "@/shared/domain/errors";

export function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new ConfigurationError(`Missing environment variable: ${name}`);
  }

  return value;
}

export function optionalEnv(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new ConfigurationError(`Invalid numeric environment variable: ${name}`);
  }

  return value;
}

export function sessionTtlMs(): number {
  return envNumber("SESSION_TTL_HOURS", 24) * 60 * 60 * 1000;
}

export function accessTtlMs(): number {
  return envNumber("ACCESS_TTL_MINUTES", 15) * 60 * 1000;
}

export function isSecureCookie(): boolean {
  const publicUrl = optionalEnv("APP_PUBLIC_URL");
  return publicUrl.startsWith("https://") || process.env.NODE_ENV === "production";
}
