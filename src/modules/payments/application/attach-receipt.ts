import { DomainError } from "@/shared/domain/errors";
import { createId, createPublicId } from "@/shared/domain/ids";
import type { Clock } from "@/shared/domain/clock";
import type { OrderRepository } from "@/modules/orders/domain/ports/order-repository";
import type { JobRepository } from "@/modules/jobs/domain/ports/job-repository";
import type { Receipt } from "@/modules/payments/domain/receipt";
import type { ReceiptRepository } from "@/modules/payments/domain/ports/receipt-repository";
import type { ReceiptStorage } from "@/modules/payments/domain/ports/receipt-storage";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 8 * 1024 * 1024;

export class AttachReceipt {
  constructor(
    private readonly orders: OrderRepository,
    private readonly receipts: ReceiptRepository,
    private readonly storage: ReceiptStorage,
    private readonly jobs: JobRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    phone: string;
    bytes: Uint8Array;
    mimeType: string;
  }): Promise<Receipt> {
    if (!ALLOWED.has(input.mimeType)) {
      throw new DomainError("Envía una imagen o un PDF.", "INVALID_RECEIPT");
    }
    if (input.bytes.byteLength === 0 || input.bytes.byteLength > MAX_BYTES) {
      throw new DomainError("El comprobante supera el tamaño permitido.", "INVALID_RECEIPT");
    }

    const order = await this.orders.findOpenByPhone(input.phone);
    if (!order || order.status !== "awaiting_receipt") {
      throw new DomainError("No hay una compra esperando comprobante.", "ORDER_NOT_WAITING");
    }

    const extension = input.mimeType === "application/pdf" ? "pdf" : "jpg";
    const fileName = `${createPublicId()}.${extension}`;
    const storagePath = await this.storage.save(fileName, input.bytes);
    const receipt: Receipt = {
      id: createId(),
      orderId: order.id,
      phone: input.phone,
      mimeType: input.mimeType,
      fileName,
      storagePath,
      createdAt: this.clock.now(),
    };

    const updated = await this.orders.transition(order.id, "awaiting_receipt", "receipt_received");
    if (!updated) {
      throw new DomainError("El pedido ya no espera comprobante.", "ORDER_NOT_WAITING");
    }

    await this.receipts.save(receipt);
    await this.jobs.cancelForOrder(order.id, this.clock.now());
    return receipt;
  }
}
