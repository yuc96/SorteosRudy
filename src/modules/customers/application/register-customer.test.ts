import { describe, expect, test } from "bun:test";
import { RegisterCustomer } from "@/modules/customers/application/register-customer";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";
import type { Clock } from "@/shared/domain/clock";
import { DomainError } from "@/shared/domain/errors";

const now = new Date("2026-12-21T17:00:00.000Z");
const clock: Clock = { now: () => now };

class MemoryCustomers implements CustomerRepository {
  constructor(public items: Customer[] = []) {}
  async findById(id: string) {
    return this.items.find((item) => item.id === id) ?? null;
  }
  async findByPhone(phone: string) {
    return this.items.find((item) => item.phone === phone) ?? null;
  }
  async findByCedula(cedula: string) {
    return this.items.find((item) => item.cedula === cedula) ?? null;
  }
  async save(customer: Customer) {
    const index = this.items.findIndex((item) => item.id === customer.id);
    if (index >= 0) {
      this.items[index] = customer;
      return;
    }
    this.items.push(customer);
  }
  async list() {
    return this.items;
  }
}

const existing: Customer = {
  id: "c1",
  phone: "593991234567",
  cedula: "1712345675",
  firstName: "Ana",
  lastName: "Lopez",
  createdAt: now,
  updatedAt: now,
};

describe("RegisterCustomer", () => {
  test("creates a customer with a valid cedula", async () => {
    const customers = new MemoryCustomers();
    const customer = await new RegisterCustomer(customers, clock).execute({
      phone: "593991234567",
      cedula: "1712345675",
      firstName: "Ana",
      lastName: "Lopez",
    });
    expect(customer.cedula).toBe("1712345675");
    expect(customers.items).toHaveLength(1);
  });

  test("rejects a phone already registered with another cedula", async () => {
    const customers = new MemoryCustomers([existing]);
    await expect(
      new RegisterCustomer(customers, clock).execute({
        phone: "593991234567",
        cedula: "1710034065",
        firstName: "Luis",
        lastName: "Perez",
      }),
    ).rejects.toMatchObject({ code: "PHONE_TAKEN" } satisfies Partial<DomainError>);
  });

  test("rejects a cedula already registered with another phone", async () => {
    const customers = new MemoryCustomers([existing]);
    await expect(
      new RegisterCustomer(customers, clock).execute({
        phone: "593998887776",
        cedula: "1712345675",
        firstName: "Luis",
        lastName: "Perez",
      }),
    ).rejects.toMatchObject({ code: "CEDULA_TAKEN" } satisfies Partial<DomainError>);
  });
});
