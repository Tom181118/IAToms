import { createHash, timingSafeEqual } from "node:crypto";

/** Huella de la clave de administración. La clave es larga y aleatoria, así que no se puede deducir de aquí. */
const ADMIN_KEY_SHA256 = "2a4608329dc3921c631fa93b965793510a5fa22b8d8f6b560d058f54b4fd5d92";

/** La petición trae la clave de administración en `Authorization: Bearer …`. */
export function isAdmin(request: Request, expected = ADMIN_KEY_SHA256) {
  const key = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!key) return false;
  return timingSafeEqual(createHash("sha256").update(key.trim()).digest(), Buffer.from(expected, "hex"));
}
