import type { Db } from "mongodb";
import type { BankAccount } from "@/modules/payments/domain/bank-account";
import type { BankAccountRepository } from "@/modules/payments/domain/ports/bank-account-repository";

export class MongoBankAccountRepository implements BankAccountRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<BankAccount>("bankAccounts");
  }

  async list(): Promise<BankAccount[]> {
    return this.collection().find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  async listActive(): Promise<BankAccount[]> {
    return this.collection().find({ active: true }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).toArray();
  }

  async findById(id: string): Promise<BankAccount | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async save(account: BankAccount): Promise<void> {
    await this.collection().updateOne({ id: account.id }, { $set: account }, { upsert: true });
  }
}
