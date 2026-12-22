export type AccountType = "ahorros" | "corriente";

export type BankAccount = {
  id: string;
  bankName: string;
  accountType: AccountType;
  holderName: string;
  holderCedula: string;
  accountNumber: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};
