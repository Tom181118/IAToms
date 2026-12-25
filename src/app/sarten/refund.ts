import { cookwares, readOwned, resetCookware } from "./cookware";
import { addPower, EMPTY_STOCK, type PowerId, type Stock } from "./powers";

/** Al subir de precio, las sartenes ya compradas se devuelven una sola vez a cambio de poderes que valen lo que costaron: 10, 30 y 60 monedas. */
const GIFTS: Record<string, readonly PowerId[]> = {
  acero: ["pluma"],
  ceramica: ["pluma", "condimentos"],
  profesional: ["pluma", "condimentos", "auto"],
};
const DONE_KEY = "sarten:reinicio-sartenes";

/** Reinicia las sartenes de este dispositivo si aún no se hizo. Devuelve los poderes regalados, o `null` si no había nada que devolver. */
export function refundCookware(store: Pick<Storage, "getItem" | "setItem">): Stock | null {
  if (store.getItem(DONE_KEY) === "1") return null;
  const returned = readOwned(store).filter((cookware) => cookware !== cookwares[0]);
  store.setItem(DONE_KEY, "1");
  if (returned.length === 0) return null;
  resetCookware(store);
  const gifts = { ...EMPTY_STOCK };
  for (const id of returned.flatMap((cookware) => GIFTS[cookware.id])) {
    addPower(store, id);
    gifts[id] += 1;
  }
  return gifts;
}
