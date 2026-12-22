"use server";

import { registerAndOrder } from "@/composition/commerce";
import { DomainError } from "@/shared/domain/errors";
import { redirect } from "next/navigation";

export type CheckoutState = {
  error?: string;
  firstName: string;
  lastName: string;
  cedula: string;
  quantity: number;
};

export async function registerCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const token = String(formData.get("token") ?? "");
  const values = {
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    cedula: String(formData.get("cedula") ?? ""),
    quantity: Number(formData.get("quantity") ?? 1),
  };

  try {
    await registerAndOrder({
      token,
      cedula: values.cedula,
      firstName: values.firstName,
      lastName: values.lastName,
      quantity: values.quantity,
    });
  } catch (error) {
    const message = error instanceof DomainError ? error.message : "No se pudo registrar la compra.";
    return { ...values, error: message };
  }

  redirect(`/r/${token}?ok=1`);
}
