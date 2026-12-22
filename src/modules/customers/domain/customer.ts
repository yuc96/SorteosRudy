export type Customer = {
  id: string;
  phone: string;
  cedula: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
  updatedAt: Date;
};

export function customerFullName(customer: Customer): string {
  return `${customer.firstName} ${customer.lastName}`.trim();
}
