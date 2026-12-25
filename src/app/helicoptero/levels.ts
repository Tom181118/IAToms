import { forestFleet } from "./forest-fleet";
import { CITY_KINDS, FOREST_KINDS, type Kind } from "./shapes";
import { type Vehicle, vehicles } from "./vehicles";

export type Level = {
  id: "ciudad" | "bosque";
  name: string;
  /** Naves, de la primera a la última. La primera es gratis. */
  fleet: Vehicle[];
  /** Obstáculos que salen. */
  kinds: readonly Kind[];
};

export const levels: Level[] = [
  { id: "ciudad", name: "Ciudad", fleet: vehicles, kinds: CITY_KINDS },
  { id: "bosque", name: "Bosque", fleet: forestFleet, kinds: FOREST_KINDS },
];

const LEVEL_KEY = "helicoptero:level";

/** Último nivel jugado. */
export const readLevel = (storage: Storage) => levels.find(({ id }) => id === storage.getItem(LEVEL_KEY)) ?? levels[0];
export const saveLevel = (storage: Storage, level: Level) => storage.setItem(LEVEL_KEY, level.id);
