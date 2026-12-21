import type { Db } from "mongodb";
import type { HealthProbe } from "@/modules/health/domain/ports/health-probe";

const PING_TIMEOUT_MS = 2000;

export class MongoHealthProbe implements HealthProbe {
  constructor(private readonly getDb: () => Promise<Db>) {}

  async ping(): Promise<boolean> {
    try {
      const db = await this.getDb();
      await Promise.race([
        db.command({ ping: 1 }),
        new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error("MongoDB ping timed out"));
          }, PING_TIMEOUT_MS);
        }),
      ]);
      return true;
    } catch {
      return false;
    }
  }
}
