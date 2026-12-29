"use server";

import { registerAndOrder, registerFree } from "@/composition/commerce";
import { DomainError } from "@/shared/domain/errors";
import { redirect } from "next/navigation";

export type CheckoutState = {
  error?: string;
  code?: string;
  firstName: string;
  lastName: string;
  cedula: string;
  phone: string;
  quantity: number;
};

export async function registerCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const token = String(formData.get("token") ?? "");
  const free = formData.get("kind") === "free";
  const values = {
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    cedula: String(formData.get("cedula") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    quantity: Number(formData.get("quantity") ?? 1),
  };

  try {
    if (free) {
      await registerFree({
        token,
        cedula: values.cedula,
        firstName: values.firstName,
        lastName: values.lastName,
      });
    } else {
      await registerAndOrder({
        token,
        cedula: values.cedula,
        firstName: values.firstName,
        lastName: values.lastName,
        quantity: values.quantity,
      });
    }
  } catch (error) {
    if (error instanceof DomainError) {
      return { ...values, error: error.message, code: error.code };
    }
    return {
      ...values,
      error: free ? "No pudimos completar el registro." : "No pudimos completar la compra.",
      code: "UNKNOWN",
    };
  }

  redirect(`/r/${token}?ok=1`);
}
