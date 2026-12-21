import { describe, expect, test } from "bun:test";
import { CheckHealth } from "@/modules/health/application/check-health";
import type { HealthProbe } from "@/modules/health/domain/ports/health-probe";

function probeWith(available: boolean): HealthProbe {
  return {
    ping: async () => available,
  };
}

describe("CheckHealth", () => {
  test("returns ok when the probe is up", async () => {
    const useCase = new CheckHealth(probeWith(true));

    const result = await useCase.execute();

    expect(result.state).toBe("ok");
    expect(result.mongo).toBe("up");
    expect(result.checkedAt).toBeInstanceOf(Date);
  });

  test("returns degraded when the probe is down", async () => {
    const useCase = new CheckHealth(probeWith(false));

    const result = await useCase.execute();

    expect(result.state).toBe("degraded");
    expect(result.mongo).toBe("down");
  });
});
