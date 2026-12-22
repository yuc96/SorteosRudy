import type { Customer } from "@/modules/customers/domain/customer";

export interface CustomerRepository {
  findById(id: string): Promise<Customer | null>;
  findByPhone(phone: string): Promise<Customer | null>;
  findByCedula(cedula: string): Promise<Customer | null>;
  save(customer: Customer): Promise<void>;
  list(): Promise<Customer[]>;
}
