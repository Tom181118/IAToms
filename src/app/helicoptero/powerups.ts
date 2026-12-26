import { isAdminMode } from "./admin";
import { addCoins, readCoins } from "./coins";

export const CLEAR_SECONDS = 20;
const DOUBLE_GAMES = 5;

export type PowerUpId = "life" | "clear" | "double";
/** Usos que quedan de cada uno. */
export type Stock = Record<PowerUpId, number>;
/** `uses`: usos que da cada compra. */
export type PowerUp = { id: PowerUpId; name: string; detail: string; price: number; uses: number };

export const powerUps: PowerUp[] = [
  { id: "life", name: "Vida extra", detail: "Sigue al chocar", price: 60, uses: 1 },
  { id: "clear", name: "Sin edificios", detail: `${CLEAR_SECONDS} segundos`, price: 50, uses: 1 },
  { id: "double", name: "2x monedas", detail: `${DOUBLE_GAMES} partidas`, price: 70, uses: DOUBLE_GAMES },
];

export const EMPTY_STOCK: Stock = { life: 0, clear: 0, double: 0 };

/** Lo que se muestra en modo administrador, donde no se gastan. */
const UNLIMITED: Stock = { life: 99, clear: 99, double: 99 };

const keyOf = (id: PowerUpId) => `helicoptero:power:${id}`;

function readUses(storage: Storage, id: PowerUpId) {
  const uses = Number(storage.getItem(keyOf(id)));
  return Number.isSafeInteger(uses) && uses > 0 ? uses : 0;
}

export const readStock = (storage: Storage): Stock =>
  isAdminMode(storage)
    ? UNLIMITED
    : { life: readUses(storage, "life"), clear: readUses(storage, "clear"), double: readUses(storage, "double") };

/** Devuelve si alcanzaban las monedas. */
export function buyPowerUp(storage: Storage, { id, price, uses }: PowerUp) {
  if (isAdminMode(storage) || readCoins(storage) < price) return false;
  storage.setItem(keyOf(id), String(readUses(storage, id) + uses));
  addCoins(storage, -price);
  return true;
}

/** Gasta un uso. Devuelve si quedaba alguno. */
export function spendPowerUp(storage: Storage, id: PowerUpId) {
  if (isAdminMode(storage)) return true;
  const uses = readUses(storage, id);
  if (uses === 0) return false;
  storage.setItem(keyOf(id), String(uses - 1));
  return true;
}
