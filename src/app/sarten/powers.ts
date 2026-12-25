import { spendCoins } from "./coins";

export const powers = [
  { id: "pluma", price: 10 },
  { id: "auto", price: 30 },
  { id: "condimentos", price: 20 },
] as const;

export type Power = (typeof powers)[number];
export type PowerId = Power["id"];
export type Stock = Record<PowerId, number>;

/** Huevos que dan doble moneda con cada uso de los condimentos. */
export const SEASONED_EGGS = 4;

export const EMPTY_STOCK: Stock = { pluma: 0, auto: 0, condimentos: 0 };

type Store = Pick<Storage, "getItem" | "setItem">;
const stockKey = (id: PowerId) => `sarten:poder:${id}`;
const SEASONED_KEY = "sarten:sazonados";

function readCount(store: Pick<Store, "getItem">, key: string) {
  const saved = Number(store.getItem(key));
  return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
}

export function readStock(store: Pick<Store, "getItem">): Stock {
  return { pluma: readCount(store, stockKey("pluma")), auto: readCount(store, stockKey("auto")), condimentos: readCount(store, stockKey("condimentos")) };
}

export const addPower = (store: Store, id: PowerId) => store.setItem(stockKey(id), String(readStock(store)[id] + 1));

export function buyPower(store: Store, { id, price }: Power) {
  if (!spendCoins(store, price)) return false;
  addPower(store, id);
  return true;
}

/** Gasta un poder, si queda alguno. */
export function spendPower(store: Store, id: PowerId) {
  const left = readStock(store)[id];
  if (left === 0) return false;
  store.setItem(stockKey(id), String(left - 1));
  return true;
}

/** Huevos condimentados que quedan. Se guardan para no perderlos al cambiar de nivel. */
export const readSeasoned = (store: Pick<Store, "getItem">) => Math.min(SEASONED_EGGS, readCount(store, SEASONED_KEY));
export const saveSeasoned = (store: Pick<Store, "setItem">, eggs: number) => store.setItem(SEASONED_KEY, String(eggs));
