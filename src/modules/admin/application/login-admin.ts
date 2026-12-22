import { DomainError } from "@/shared/domain/errors";
import type { AdminRepository } from "@/modules/admin/domain/ports/admin-repository";
import type { PasswordHasher } from "@/modules/admin/domain/ports/password-hasher";

export class LoginAdmin {
  constructor(
    private readonly admins: AdminRepository,
    private readonly passwords: PasswordHasher,
  ) {}

  async execute(username: string, password: string) {
    const admin = await this.admins.findByUsername(username.trim().toLowerCase());
    const dummyHash = "$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQxMjM0NTY$c29tZWhhc2gxMjM0NTY3ODkwMTIzNDU2Nzg5MDEy";
    const valid = await this.passwords.verify(password, admin?.passwordHash ?? dummyHash);

    if (!admin || !valid) {
      throw new DomainError("Usuario o contraseña incorrectos.", "INVALID_CREDENTIALS");
    }

    return admin;
  }
}
