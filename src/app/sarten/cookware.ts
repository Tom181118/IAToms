import { spendCoins } from "./coins";
import { readUnlocked } from "./levels";

export type Cookware = {
  id: "hierro" | "acero" | "ceramica" | "profesional";
  price: number;
  /** Nivel al que hay que llegar para poder comprarla. */
  fromLevel: number;
  /** Cuántas veces más rápido llega el huevo al punto perfecto. */
  speed: number;
  /** Cuántas veces más dura el punto perfecto. */
  hold: number;
  colors: { edge: string; rim: string; wall: string; floor: string; handle: string; stripe: string };
};

export const cookwares: readonly Cookware[] = [
  {
    id: "hierro",
    price: 0,
    fromLevel: 1,
    speed: 1,
    hold: 1,
    colors: { edge: "#8c8c9c", rim: "#4c4c58", wall: "#18181f", floor: "#2c2c36", handle: "#d8402c", stripe: "#f08c78" },
  },
  {
    id: "acero",
    price: 25,
    fromLevel: 6,
    speed: 1.2,
    hold: 1.5,
    colors: { edge: "#fcfcfc", rim: "#c4d0dc", wall: "#8898a8", floor: "#4c5664", handle: "#a8b4c0", stripe: "#e8eef4" },
  },
  {
    id: "ceramica",
    price: 75,
    fromLevel: 11,
    speed: 1.45,
    hold: 2,
    colors: { edge: "#fcfcfc", rim: "#f4e4c8", wall: "#185850", floor: "#207068", handle: "#b87840", stripe: "#e0b070" },
  },
  {
    id: "profesional",
    price: 150,
    fromLevel: 16,
    speed: 1.75,
    hold: 3,
    colors: { edge: "#fcd8a8", rim: "#d87838", wall: "#8c3c1c", floor: "#28202c", handle: "#28202c", stripe: "#f8c84c" },
  },
];

const OWNED_KEY = "sarten:compradas";
const SELECTED_KEY = "sarten:en-uso";
type Store = Pick<Storage, "getItem" | "setItem">;

/** La de hierro siempre es tuya. */
export function readOwned(store: Pick<Store, "getItem">): Cookware[] {
  const saved = (store.getItem(OWNED_KEY) ?? "").split(",");
  return cookwares.filter((cookware) => cookware.price === 0 || saved.includes(cookware.id));
}

export function readSelected(store: Pick<Store, "getItem">): Cookware {
  const id = store.getItem(SELECTED_KEY);
  return readOwned(store).find((cookware) => cookware.id === id) ?? cookwares[0];
}

/** Deja solo la de hierro. */
export function resetCookware(store: Pick<Store, "setItem">) {
  store.setItem(OWNED_KEY, cookwares[0].id);
  store.setItem(SELECTED_KEY, cookwares[0].id);
}

/** Usa una sartén, y antes la compra si hace falta y ya se llegó a su nivel. Comprada una vez, es para siempre. */
export function takeCookware(store: Store, cookware: Cookware): "selected" | "bought" | "locked" | "no-coins" {
  const owned = readOwned(store);
  const isOwned = owned.includes(cookware);
  if (!isOwned) {
    if (readUnlocked(store) < cookware.fromLevel) return "locked";
    if (!spendCoins(store, cookware.price)) return "no-coins";
    store.setItem(OWNED_KEY, [...owned, cookware].map(({ id }) => id).join(","));
  }
  store.setItem(SELECTED_KEY, cookware.id);
  return isOwned ? "selected" : "bought";
}
