import type { Db } from "mongodb";
import type { Customer } from "@/modules/customers/domain/customer";
import type { CustomerRepository } from "@/modules/customers/domain/ports/customer-repository";

type CustomerDoc = Customer;

export class MongoCustomerRepository implements CustomerRepository {
  constructor(private readonly db: Db) {}

  private collection() {
    return this.db.collection<CustomerDoc>("customers");
  }

  async findById(id: string): Promise<Customer | null> {
    return this.collection().findOne({ id }, { projection: { _id: 0 } });
  }

  async findByPhone(phone: string): Promise<Customer | null> {
    return this.collection().findOne({ phone }, { projection: { _id: 0 } });
  }

  async findByCedula(cedula: string): Promise<Customer | null> {
    return this.collection().findOne({ cedula }, { projection: { _id: 0 } });
  }

  async save(customer: Customer): Promise<void> {
    await this.collection().updateOne({ id: customer.id }, { $set: customer }, { upsert: true });
  }

  async list(): Promise<Customer[]> {
    return this.collection().find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  }
}
