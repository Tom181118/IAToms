import type { Level } from "./levels";

const bestKey = (level: Level) => `helicoptero:best:${level.id}`;

/** Mejor puntaje de este dispositivo en un nivel. */
export function readBest(storage: Storage, level: Level) {
  const best = Number(storage.getItem(bestKey(level)));
  return Number.isSafeInteger(best) && best > 0 ? best : 0;
}

/** Guarda el puntaje solo si mejora el récord. Devuelve el récord que queda. */
export function saveBest(storage: Storage, level: Level, score: number) {
  const best = Math.max(score, readBest(storage, level));
  storage.setItem(bestKey(level), String(best));
  return best;
}
