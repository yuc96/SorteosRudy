const COEFFICIENTS = [2, 1, 2, 1, 2, 1, 2, 1, 2] as const;

export function normalizeCedula(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export function cedulaInvalidReason(value: string): string | null {
  const cedula = normalizeCedula(value);

  if (!/^\d{10}$/.test(cedula)) {
    return "La cédula debe tener exactamente 10 dígitos.";
  }

  const province = Number(cedula.slice(0, 2));
  if ((province < 1 || province > 24) && province !== 30) {
    return "Los dos primeros dígitos deben ser una provincia válida.";
  }

  if (Number(cedula[2]) >= 6) {
    return "El tercer dígito de una cédula debe ser menor que 6.";
  }

  let sum = 0;
  for (let index = 0; index < 9; index += 1) {
    let product = Number(cedula[index]) * COEFFICIENTS[index];
    if (product >= 10) {
      product -= 9;
    }
    sum += product;
  }

  const verifier = (10 - (sum % 10)) % 10;
  if (verifier !== Number(cedula[9])) {
    return "La cédula no es válida.";
  }

  return null;
}

export function isValidCedula(value: string): boolean {
  return cedulaInvalidReason(value) === null;
}
