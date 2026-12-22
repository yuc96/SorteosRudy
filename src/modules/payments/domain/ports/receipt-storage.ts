export interface ReceiptStorage {
  save(fileName: string, bytes: Uint8Array): Promise<string>;
  read(storagePath: string): Promise<Uint8Array>;
}
