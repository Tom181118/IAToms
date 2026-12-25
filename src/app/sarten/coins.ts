/** Monedas ganadas: cada huevo servido vale una. */
export const COINS_PER_EGG = 1;

const COINS_KEY = "sarten:monedas";
type Store = Pick<Storage, "getItem" | "setItem">;

export function readCoins(store: Pick<Store, "getItem">) {
  const saved = Math.floor(Number(store.getItem(COINS_KEY)));
  return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
}

/** Suma las monedas de los huevos servidos y devuelve el total. */
export function earnCoins(store: Store, eggs: number) {
  const total = readCoins(store) + eggs * COINS_PER_EGG;
  store.setItem(COINS_KEY, String(total));
  return total;
}

/** Gasta monedas solo si alcanzan. */
export function spendCoins(store: Store, price: number) {
  const coins = readCoins(store);
  if (coins < price) return false;
  store.setItem(COINS_KEY, String(coins - price));
  return true;
}
