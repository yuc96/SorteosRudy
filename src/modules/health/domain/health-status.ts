export type HealthState = "ok" | "degraded";
export type DependencyState = "up" | "down";

export type HealthStatus = {
  state: HealthState;
  mongo: DependencyState;
  checkedAt: Date;
};
