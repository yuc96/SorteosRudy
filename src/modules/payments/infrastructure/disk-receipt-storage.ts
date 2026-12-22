import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { ReceiptStorage } from "@/modules/payments/domain/ports/receipt-storage";

const ROOT = path.join(process.cwd(), "storage", "receipts");

export class DiskReceiptStorage implements ReceiptStorage {
  async save(fileName: string, bytes: Uint8Array): Promise<string> {
    await mkdir(ROOT, { recursive: true });
    const storagePath = path.join(ROOT, fileName);
    await Bun.write(storagePath, bytes);
    return storagePath;
  }

  async read(storagePath: string): Promise<Uint8Array> {
    const resolved = path.resolve(storagePath);
    if (!resolved.startsWith(ROOT)) {
      throw new Error("Ruta de comprobante inválida.");
    }
    const file = Bun.file(resolved);
    return new Uint8Array(await file.arrayBuffer());
  }
}
