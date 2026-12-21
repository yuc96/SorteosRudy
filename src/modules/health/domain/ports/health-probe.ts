export interface HealthProbe {
  ping(): Promise<boolean>;
}
