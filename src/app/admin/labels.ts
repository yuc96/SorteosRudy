export function raffleStatusLabel(status: string) {
  switch (status) {
    case "draft":
      return "Borrador";
    case "selling":
      return "En venta";
    case "closed":
      return "Ventas cerradas";
    case "drawing":
      return "Sorteando";
    case "completed":
      return "Completado";
    case "archived":
      return "Cerrado";
    default:
      return status;
  }
}

export function orderStatusLabel(status: string) {
  switch (status) {
    case "awaiting_receipt":
      return "Esperando comprobante";
    case "receipt_received":
      return "Comprobante recibido";
    case "approved":
      return "Aprobado";
    case "rejected":
      return "Rechazado";
    case "cancelled":
      return "Cancelado";
    default:
      return status;
  }
}

export function ticketStatusLabel(status: string) {
  switch (status) {
    case "issued":
      return "Emitido";
    case "winner":
      return "Ganador";
    case "verified":
      return "Verificado";
    default:
      return status;
  }
}

export function accountTypeLabel(type: string) {
  return type === "corriente" ? "Corriente" : "Ahorros";
}
