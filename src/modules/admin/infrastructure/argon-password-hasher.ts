import type { PasswordHasher } from "@/modules/admin/domain/ports/password-hasher";
import { hashPassword, verifyPassword } from "@/shared/infrastructure/crypto";

export class ArgonPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return hashPassword(password);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    try {
      return await verifyPassword(password, hash);
    } catch {
      return false;
    }
  }
}
