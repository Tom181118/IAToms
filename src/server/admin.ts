import { createHash, timingSafeEqual } from "node:crypto";

/** Huellas de las claves de administración. Son largas y aleatorias, así que no se pueden deducir de aquí. Para anular una, se borra su línea. */
const ADMIN_KEYS_SHA256 = [
  "2a4608329dc3921c631fa93b965793510a5fa22b8d8f6b560d058f54b4fd5d92",
  "6e880130014711fb136c6e48d9767a4b6011e9862f0b1e1636d9ade9c35970c8",
];

/** La petición trae una clave de administración en `Authorization: Bearer …`. */
export function isAdmin(request: Request, expected: readonly string[] = ADMIN_KEYS_SHA256) {
  const key = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!key) return false;
  const digest = createHash("sha256").update(key.trim()).digest();
  return expected.some((hash) => timingSafeEqual(digest, Buffer.from(hash, "hex")));
}
