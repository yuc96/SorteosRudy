import { formatMoney } from "@/shared/domain/money";
import type { BankAccount } from "@/modules/payments/domain/bank-account";

export function formatAccountMessage(input: {
  quantity: number;
  amountCents: number;
  accounts: BankAccount[];
}): string {
  const lines = [
    `✅ Pedido registrado: ${input.quantity} boleto(s).`,
    `💵 Debes transferir ${formatMoney(input.amountCents)}.`,
    "",
    "Copia estos datos:",
  ];

  for (const account of input.accounts) {
    lines.push(
      "",
      `🏦 ${account.bankName}`,
      `Tipo: ${account.accountType === "ahorros" ? "Cuenta de ahorros" : "Cuenta corriente"}`,
      `Titular: ${account.holderName}`,
      `Cédula: ${account.holderCedula}`,
      `Número: ${account.accountNumber}`,
    );
  }

  lines.push("", "Cuando pagues, envía la foto o el PDF del comprobante por este chat.");
  return lines.join("\n");
}
