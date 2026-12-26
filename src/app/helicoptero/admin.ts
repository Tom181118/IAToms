import { isKeyLike } from "@/shared/games/player";

/** Modo de pruebas: abre todos los niveles, naves y power ups sin gastar nada. */
const MODE_KEY = "helicoptero:admin";

export const isAdminMode = (storage: Pick<Storage, "getItem">) => storage.getItem(MODE_KEY) === "1";
export const setAdminMode = (storage: Pick<Storage, "setItem">, on: boolean) => storage.setItem(MODE_KEY, on ? "1" : "0");

/** Pregunta al servidor si la clave vale. */
export async function checkKey(key: string) {
  if (!isKeyLike(key)) return false;
  const res = await fetch("/api/admin", { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok && res.status !== 401) throw new Error(`HTTP ${res.status}`);
  return res.ok;
}
