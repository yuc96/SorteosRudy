import { SignJWT, jwtVerify } from "jose";
import { requireEnv } from "@/shared/infrastructure/env";

export type AdminClaims = {
  sub: string;
  role: "admin";
  jti: string;
};

function secretKey(): Uint8Array {
  return new TextEncoder().encode(requireEnv("JWT_SECRET"));
}

export async function signAdminAccessToken(
  claims: AdminClaims,
  expiresAt: Date,
): Promise<string> {
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(claims.sub)
    .setJti(claims.jti)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secretKey());
}

export async function verifyAdminAccessToken(token: string): Promise<AdminClaims | null> {
  try {
    const { payload, protectedHeader } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });

    if (protectedHeader.alg !== "HS256" || payload.role !== "admin" || !payload.sub || !payload.jti) {
      return null;
    }

    return { sub: payload.sub, role: "admin", jti: payload.jti };
  } catch {
    return null;
  }
}
