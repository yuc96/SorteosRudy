import { MongoClient, type Db } from "mongodb";
import { requireEnv } from "@/shared/infrastructure/env";

type MongoGlobal = typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

function createClientPromise(): Promise<MongoClient> {
  const client = new MongoClient(requireEnv("MONGODB_URI"), {
    connectTimeoutMS: 2000,
    serverSelectionTimeoutMS: 2000,
    socketTimeoutMS: 10000,
  });

  return client.connect().catch((error: unknown) => {
    const globalForMongo = globalThis as MongoGlobal;
    globalForMongo._mongoClientPromise = undefined;
    throw error;
  });
}

export function getMongoClient(): Promise<MongoClient> {
  const globalForMongo = globalThis as MongoGlobal;

  if (!globalForMongo._mongoClientPromise) {
    globalForMongo._mongoClientPromise = createClientPromise();
  }

  return globalForMongo._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(requireEnv("MONGODB_DB"));
}

export async function closeMongoClient(): Promise<void> {
  const globalForMongo = globalThis as MongoGlobal;
  if (!globalForMongo._mongoClientPromise) {
    return;
  }

  const client = await globalForMongo._mongoClientPromise;
  globalForMongo._mongoClientPromise = undefined;
  await client.close();
}
