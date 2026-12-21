import type { HealthProbe } from "@/modules/health/domain/ports/health-probe";

export class InMemoryHealthProbe implements HealthProbe {
  constructor(private readonly available: boolean) {}

  async ping(): Promise<boolean> {
    return this.available;
  }
}
