import { isAdminMode } from "./admin";
import { addCoins, readCoins } from "./coins";
import type { Level } from "./levels";
import { readStock, type Stock } from "./powerups";
import type { Vehicle } from "./vehicles";

/** Naves compradas de todos los niveles. */
const OWNED_KEY = "helicoptero:ships";
const selectedKey = (level: Level) => `helicoptero:ship:${level.id}`;

export type Garage = { coins: number; owned: Vehicle[]; selected: Vehicle; stock: Stock };

const readIds = (storage: Storage) => (storage.getItem(OWNED_KEY) ?? "").split(",").filter(Boolean);

/** Lo que el jugador tiene guardado en este navegador para un nivel. Las naves gratis siempre están incluidas. */
export function readGarage(storage: Storage, level: Level): Garage {
  const ids = readIds(storage);
  const all = isAdminMode(storage);
  const owned = level.fleet.filter((ship) => all || ship.price === 0 || ids.includes(ship.id));
  const selectedId = storage.getItem(selectedKey(level));
  return {
    coins: readCoins(storage),
    owned,
    selected: owned.find((ship) => ship.id === selectedId) ?? owned[0],
    stock: readStock(storage),
  };
}

/** Elige la nave; si no es suya, la compra antes. No hace nada si no alcanza. */
export function takeShip(storage: Storage, level: Level, ship: Vehicle): "bought" | "selected" | "too-expensive" {
  const { coins, owned } = readGarage(storage, level);
  const isOwned = owned.includes(ship);
  if (!isOwned) {
    if (coins < ship.price) return "too-expensive";
    storage.setItem(OWNED_KEY, [...readIds(storage), ship.id].join(","));
    addCoins(storage, -ship.price);
  }
  storage.setItem(selectedKey(level), ship.id);
  return isOwned ? "selected" : "bought";
}

/** Gasta la nave elegida al despegar: las de pago duran una partida. */
export function spendShip(storage: Storage, level: Level) {
  if (isAdminMode(storage)) return;
  const { selected } = readGarage(storage, level);
  storage.setItem(OWNED_KEY, readIds(storage).filter((id) => id !== selected.id).join(","));
}
