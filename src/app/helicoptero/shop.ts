import { addCoins, readCoins } from "./coins";
import { readStock, type Stock } from "./powerups";
import { type Vehicle, vehicles } from "./vehicles";

const OWNED_KEY = "helicoptero:ships";
const SELECTED_KEY = "helicoptero:ship";

export type Garage = { coins: number; owned: Vehicle[]; selected: Vehicle; stock: Stock };

/** Lo que el jugador tiene guardado en este navegador. Las naves gratis siempre están incluidas. */
export function readGarage(storage: Storage): Garage {
  const ids = (storage.getItem(OWNED_KEY) ?? "").split(",");
  const owned = vehicles.filter((ship) => ship.price === 0 || ids.includes(ship.id));
  const selectedId = storage.getItem(SELECTED_KEY);
  return {
    coins: readCoins(storage),
    owned,
    selected: owned.find((ship) => ship.id === selectedId) ?? owned[0],
    stock: readStock(storage),
  };
}

/** Elige la nave; si no es suya, la compra antes. No hace nada si no alcanza. */
export function takeShip(storage: Storage, ship: Vehicle): "bought" | "selected" | "too-expensive" {
  const { coins, owned } = readGarage(storage);
  const isOwned = owned.includes(ship);
  if (!isOwned) {
    if (coins < ship.price) return "too-expensive";
    storage.setItem(OWNED_KEY, [...owned, ship].map(({ id }) => id).join(","));
    addCoins(storage, -ship.price);
  }
  storage.setItem(SELECTED_KEY, ship.id);
  return isOwned ? "selected" : "bought";
}

/** Gasta la nave elegida al despegar: las de pago duran una partida. */
export function spendShip(storage: Storage) {
  const { owned, selected } = readGarage(storage);
  if (selected.price === 0) return;
  storage.setItem(OWNED_KEY, owned.filter((ship) => ship !== selected).map(({ id }) => id).join(","));
}
