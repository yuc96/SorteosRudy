import { DomainError } from "@/shared/domain/errors";
import { createId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import { cedulaInvalidReason, normalizeCedula } from "@/modules/customers/domain/cedula";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";

export class RegisterCustomer {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    phone: string;
    cedula: string;
    firstName: string;
    lastName: string;
  }): Promise<Customer> {
    const cedula = normalizeCedula(input.cedula);
    const reason = cedulaInvalidReason(cedula);
    if (reason) {
      throw new DomainError(reason, "INVALID_CEDULA");
    }

    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    if (firstName.length < 2 || lastName.length < 2) {
      throw new DomainError("Nombres y apellidos son obligatorios.", "INVALID_NAME");
    }

    const existingPhone = await this.customers.findByPhone(input.phone);
    const existingCedula = await this.customers.findByCedula(cedula);

    if (existingCedula && existingCedula.phone !== input.phone) {
      throw new DomainError("Esa cédula ya está registrada con otro teléfono.", "CEDULA_TAKEN");
    }

    if (existingPhone && existingPhone.cedula !== cedula) {
      throw new DomainError("Ese teléfono ya está registrado con otra cédula.", "PHONE_TAKEN");
    }

    const now = this.clock.now();
    const customer: Customer = {
      id: existingPhone?.id ?? createId(),
      phone: input.phone,
      cedula,
      firstName,
      lastName,
      createdAt: existingPhone?.createdAt ?? now,
      updatedAt: now,
    };

    await this.customers.save(customer);
    return customer;
  }
}
