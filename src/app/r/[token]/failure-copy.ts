export type CheckoutFailure = {
  code: string;
  title: string;
  detail: string;
  action: string;
  field?: "cedula" | "name" | "phone";
};

export function checkoutFailure(code: string | undefined, fallback: string, free: boolean): CheckoutFailure {
  switch (code) {
    case "INVALID_CEDULA":
      return {
        code,
        title: "Revisa la cédula",
        detail: fallback || "Debe tener 10 dígitos y ser una cédula ecuatoriana válida.",
        action: "Corregir cédula",
        field: "cedula",
      };
    case "INVALID_PHONE":
      return {
        code,
        title: "Revisa el celular",
        detail: fallback || "Escribe un celular ecuatoriano, por ejemplo 0991234567.",
        action: "Corregir celular",
        field: "phone",
      };
    case "INVALID_NAME":
      return {
        code,
        title: "Revisa tus datos",
        detail: "Nombres y apellidos son obligatorios.",
        action: "Corregir datos",
        field: "name",
      };
    case "CEDULA_TAKEN":
      return {
        code,
        title: "Esa cédula ya está en uso",
        detail: "Está registrada con otro WhatsApp. Usa tu cédula o escribe desde ese número.",
        action: "Entendido",
        field: "cedula",
      };
    case "PHONE_TAKEN":
      return {
        code,
        title: "Ese celular ya está en uso",
        detail: "Está registrado con otra cédula. Usa el número de esa persona o escribe otra cédula.",
        action: "Corregir celular",
        field: "phone",
      };
    case "ALREADY_REGISTERED":
      return {
        code,
        title: "Ya estás participando",
        detail: "Esta cédula o este WhatsApp ya tiene boletos en este sorteo.",
        action: "Entendido",
      };
    case "ORDER_OPEN":
      return {
        code,
        title: "Tienes una compra abierta",
        detail: "Termina esa transferencia o espera a que venza para comprar de nuevo.",
        action: "Entendido",
      };
    case "SOLD_OUT":
      return {
        code,
        title: "Ya no quedan boletos",
        detail: "Este sorteo se llenó.",
        action: "Entendido",
      };
    case "RAFFLE_CLOSED":
      return {
        code,
        title: free ? "El registro ya cerró" : "La venta ya cerró",
        detail: free
          ? "Este sorteo ya no recibe registros."
          : "Este sorteo ya no está a la venta.",
        action: "Entendido",
      };
    case "INVALID_TOKEN":
      return {
        code,
        title: "Este enlace ya no sirve",
        detail: "Vuelve a WhatsApp y pide uno nuevo.",
        action: "Entendido",
      };
    case "TICKET_DELIVERY_FAILED":
      return {
        code,
        title: "Tu registro quedó guardado, pero no pudimos enviar el PDF",
        detail: "Escríbenos por WhatsApp para reenviártelo.",
        action: "Entendido",
      };
    case "INVALID_QUANTITY":
      return {
        code,
        title: "Revisa la cantidad",
        detail: "Elige cuántos boletos quieres comprar.",
        action: "Corregir cantidad",
      };
    default:
      return {
        code: code ?? "UNKNOWN",
        title: free ? "No pudimos completar el registro" : "No pudimos completar la compra",
        detail: fallback || "Vuelve a intentarlo.",
        action: "Reintentar",
      };
  }
}
