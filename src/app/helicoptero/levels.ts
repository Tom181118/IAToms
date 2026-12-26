import type { GameId } from "@/shared/games/config";
import { isAdminMode } from "./admin";
import { CITY_PACE, JUNGLE_PACE, type Pace } from "./engine";
import { jungleFleet } from "./jungle-fleet";
import { jungleSong } from "./jungle-song";
import { CITY_KINDS, JUNGLE_KINDS, type Kind } from "./shapes";
import { citySong, type Song } from "./song";
import { type Vehicle, vehicles } from "./vehicles";

export type Level = {
  id: "ciudad" | "selva";
  name: string;
  /** Cada nivel tiene su ranking. */
  ranking: GameId;
  /** Naves, de la primera a la última. La primera es gratis. */
  fleet: Vehicle[];
  /** Obstáculos que salen. */
  kinds: readonly Kind[];
  pace: Pace;
  song: Song;
  /** Nivel que hay que completar antes, y cuántas veces. */
  requires?: { level: Level; times: number };
};

const city: Level = { id: "ciudad", name: "Ciudad", ranking: "helicoptero", fleet: vehicles, kinds: CITY_KINDS, pace: CITY_PACE, song: citySong };

export const levels: Level[] = [
  city,
  {
    id: "selva",
    name: "Selva",
    ranking: "helicoptero-selva",
    fleet: jungleFleet,
    kinds: JUNGLE_KINDS,
    pace: JUNGLE_PACE,
    song: jungleSong,
    requires: { level: city, times: 2 },
  },
];

const LEVEL_KEY = "helicoptero:level";

const completedKey = (level: Level) => `helicoptero:completed:${level.id}`;

/** Un nivel se completa al llegar a su última nave; después se puede seguir volando. */
export const goalOf = (level: Level) => level.fleet[level.fleet.length - 1].from;

/** Partidas en las que se ha completado. */
export function readCompleted(storage: Storage, level: Level) {
  const times = Number(storage.getItem(completedKey(level)));
  return Number.isSafeInteger(times) && times > 0 ? times : 0;
}

export function addCompleted(storage: Storage, level: Level) {
  storage.setItem(completedKey(level), String(readCompleted(storage, level) + 1));
}

export const isUnlocked = (storage: Storage, { requires }: Level) =>
  !requires || isAdminMode(storage) || readCompleted(storage, requires.level) >= requires.times;

/** Último nivel jugado, si sigue disponible. */
export const readLevel = (storage: Storage) =>
  levels.find((level) => level.id === storage.getItem(LEVEL_KEY) && isUnlocked(storage, level)) ?? levels[0];
export const saveLevel = (storage: Storage, level: Level) => storage.setItem(LEVEL_KEY, level.id);
