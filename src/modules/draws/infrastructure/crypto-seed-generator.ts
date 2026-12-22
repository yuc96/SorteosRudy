import type { SeedGenerator } from "@/modules/draws/domain/ports/seed-generator";
import { randomToken } from "@/shared/infrastructure/crypto";

export class CryptoSeedGenerator implements SeedGenerator {
  serverSeed(): string {
    return randomToken(32);
  }
}
