import "server-only";
import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import type { z } from "zod";
import { authConfig } from "./config";

function key() {
  const config = authConfig();
  if (!config) throw new Error("Authentication is not configured");
  return createHash("sha256").update(config.sessionSecret).digest();
}

/** Encrypts and authenticates a cookie payload. `purpose` stops one cookie being replayed as another. */
export function seal(payload: Record<string, unknown>, purpose: string, maxAge: number) {
  return new EncryptJWT(payload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(purpose)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .encrypt(key());
}

/** Null for anything missing, tampered with, expired, or of the wrong shape. */
export async function unseal<Schema extends z.ZodType>(
  value: string | undefined,
  purpose: string,
  schema: Schema,
): Promise<z.infer<Schema> | null> {
  if (!value || !authConfig()) return null;
  try {
    const { payload } = await jwtDecrypt(value, key(), { audience: purpose });
    return schema.safeParse(payload).data ?? null;
  } catch {
    return null;
  }
}
