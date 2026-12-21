import { ConfigurationError } from "@/shared/domain/errors";

export function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new ConfigurationError(`Missing environment variable: ${name}`);
  }

  return value;
}
