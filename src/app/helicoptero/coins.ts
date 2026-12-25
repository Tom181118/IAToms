export const POINTS_PER_COIN = 2;

const KEY = "helicoptero:coins";

/** Monedas ganadas en una partida con ese puntaje. */
export const coinsFor = (score: number) => Math.floor(score / POINTS_PER_COIN);

export function readCoins(storage: Storage) {
  const coins = Number(storage.getItem(KEY));
  return Number.isSafeInteger(coins) && coins > 0 ? coins : 0;
}

/** Suma al saldo guardado en este navegador y devuelve el total. */
export function addCoins(storage: Storage, amount: number) {
  const total = readCoins(storage) + amount;
  storage.setItem(KEY, String(total));
  return total;
}
