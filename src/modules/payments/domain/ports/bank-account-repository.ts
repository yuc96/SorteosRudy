import type { BankAccount } from "@/modules/payments/domain/bank-account";

export interface BankAccountRepository {
  list(): Promise<BankAccount[]>;
  listActive(): Promise<BankAccount[]>;
  findById(id: string): Promise<BankAccount | null>;
  save(account: BankAccount): Promise<void>;
}
