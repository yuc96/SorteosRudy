import type { Db } from "mongodb";

export async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("admins").createIndex({ username: 1 }, { unique: true }),
    db.collection("refreshTokens").createIndex({ tokenHash: 1 }, { unique: true }),
    db.collection("refreshTokens").createIndex({ id: 1 }, { unique: true }),
    db.collection("customers").createIndex({ phone: 1 }, { unique: true }),
    db.collection("customers").createIndex({ cedula: 1 }, { unique: true }),
    db.collection("tickets").createIndex({ publicId: 1 }, { unique: true }),
    db.collection("tickets").createIndex({ raffleId: 1, number: 1 }, { unique: true }),
    db.collection("inboundMessages").createIndex({ providerMessageId: 1 }, { unique: true }),
    db.collection("jobs").createIndex({ doneAt: 1, runAt: 1 }),
    db.collection("orders").createIndex({ phone: 1, status: 1 }),
    db.collection("orders").createIndex({ raffleId: 1, customerId: 1, status: 1 }),
    db.collection("orders").createIndex({ raffleId: 1, phone: 1, status: 1 }),
    db.collection("raffles").createIndex({ status: 1, createdAt: -1 }),
    db.collection("draws").createIndex({ raffleId: 1 }, { unique: true }),
  ]);
}
