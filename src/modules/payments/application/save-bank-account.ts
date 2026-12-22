import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import { cedulaInvalidReason, normalizeCedula } from "@/modules/customers/domain/cedula";
import type { AccountType, BankAccount } from "@/modules/payments/domain/bank-account";
import type { BankAccountRepository } from "@/modules/payments/domain/ports/bank-account-repository";

export class SaveBankAccount {
  constructor(
    private readonly accounts: BankAccountRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    id?: string;
    bankName: string;
    accountType: AccountType;
    holderName: string;
    holderCedula: string;
    accountNumber: string;
    active: boolean;
  }): Promise<BankAccount> {
    const holderCedula = normalizeCedula(input.holderCedula);
    const reason = cedulaInvalidReason(holderCedula);
    if (reason) {
      throw new DomainError(reason, "INVALID_CEDULA");
    }

    if (!input.bankName.trim() || !input.holderName.trim() || !input.accountNumber.trim()) {
      throw new DomainError("Completa los datos de la cuenta.", "INVALID_ACCOUNT");
    }

    const current = input.id ? await this.accounts.findById(input.id) : null;
    const now = this.clock.now();
    const account: BankAccount = {
      id: current?.id ?? createId(),
      bankName: input.bankName.trim(),
      accountType: input.accountType,
      holderName: input.holderName.trim(),
      holderCedula,
      accountNumber: input.accountNumber.trim(),
      active: input.active,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    };

    await this.accounts.save(account);
    return account;
  }
}
