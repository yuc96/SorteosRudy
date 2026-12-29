"use server";

import { registerPublic } from "@/composition/commerce";
import { DomainError } from "@/shared/domain/errors";
import { redirect } from "next/navigation";
import type { CheckoutState } from "@/app/r/[token]/actions";

export async function registerPublicCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const free = formData.get("kind") === "free";
  const values = {
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    cedula: String(formData.get("cedula") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    quantity: Number(formData.get("quantity") ?? 1),
  };

  try {
    await registerPublic({
      phone: values.phone,
      cedula: values.cedula,
      firstName: values.firstName,
      lastName: values.lastName,
      quantity: values.quantity,
    });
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

  redirect("/registro?ok=1");
}
