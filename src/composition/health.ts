import { CheckHealth } from "@/modules/health/application/check-health";
import { MongoHealthProbe } from "@/modules/health/infrastructure/mongo-health-probe";
import { getMongoDb } from "@/shared/infrastructure/mongo/client";

export function makeCheckHealth(): CheckHealth {
  return new CheckHealth(new MongoHealthProbe(getMongoDb));
}
