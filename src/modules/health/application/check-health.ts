import type { HealthProbe } from "@/modules/health/domain/ports/health-probe";
import type { HealthStatus } from "@/modules/health/domain/health-status";

export class CheckHealth {
  constructor(private readonly probe: HealthProbe) {}

  async execute(): Promise<HealthStatus> {
    const mongoUp = await this.probe.ping();

    return {
      state: mongoUp ? "ok" : "degraded",
      mongo: mongoUp ? "up" : "down",
      checkedAt: new Date(),
    };
  }
}
