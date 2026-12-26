import { createHash, timingSafeEqual } from "node:crypto";

/** Huellas SHA-256 de las claves de administración, separadas por comas. Están en Vercel, no en el repo, que es público. Sin ellas no entra nadie. */
export const parseHashes = (value = "") => value.split(",").map((hash) => hash.trim()).filter((hash) => /^[0-9a-f]{64}$/.test(hash));

/** La petición trae una clave de administración en `Authorization: Bearer …`. */
export function isAdmin(request: Request, expected = parseHashes(process.env.ADMIN_KEYS_SHA256)) {
  const key = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!key) return false;
  const digest = createHash("sha256").update(key.trim()).digest();
  return expected.some((hash) => timingSafeEqual(digest, Buffer.from(hash, "hex")));
}
