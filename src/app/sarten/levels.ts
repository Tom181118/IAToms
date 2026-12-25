import { type Recipe, recipes } from "./eggs";

export const LAST_LEVEL = 20;
export const LEVELS_PER_PAN = 5;

export type Level = {
  pans: number;
  /** Huevos que hay que servir. */
  goal: number;
  /** Segundos hasta quemarse con fuego medio. */
  seconds: number;
  recipes: Recipe[];
  /** El fuego de cada sartén sube y baja solo. */
  flamesChange: boolean;
  good: readonly [number, number];
  perfect: readonly [number, number];
};

export function levelConfig(level: number): Level {
  const progress = (level - 1) / (LAST_LEVEL - 1);
  const block = Math.floor((level - 1) / LEVELS_PER_PAN);
  const pans = block + 1;
  const good = 0.36 - 0.08 * progress;
  const perfect = 0.16 - 0.05 * progress;
  const middle = 0.68;
  return {
    pans,
    goal: pans * 3 + ((level - 1) % LEVELS_PER_PAN),
    seconds: 7.5 - 3.7 * progress,
    recipes: recipes.filter((recipe) => recipe.fromLevel <= level),
    flamesChange: level >= 4,
    good: [middle - good / 2, middle + good / 2],
    perfect: [middle - perfect / 2, middle + perfect / 2],
  };
}

/** Huevos servidos con los que el modo infinito estrena la segunda, tercera y cuarta sartén. */
const ENDLESS_PANS = [5, 15, 30];
const ENDLESS_RECIPES: Record<Recipe["id"], number> = { frito: 0, revuelto: 3, tortilla: 10 };

/** Lo que ha acelerado el modo infinito: de 0 al empezar hacia 1, sin llegar nunca. */
const endlessPace = (served: number) => 1 - 0.5 ** (served / 45);

/** Pulso de la música del modo infinito: acelera a la par que la cocción. */
export const endlessTempo = (served: number) => 88 + 110 * endlessPace(served);

/** Pulso de la música de un reto, más urgente según se acaba el tiempo. */
export const duelTempo = (left: number, total: number) => 108 + 60 * (1 - left / total);

/** Modo infinito: no hay meta y la dificultad sube con cada huevo servido, sin dejar de acelerar. */
export function endlessConfig(served: number): Level {
  const progress = Math.min(1, served / 60);
  const hardest = levelConfig(1 + progress * (LAST_LEVEL - 1));
  return {
    pans: 1 + ENDLESS_PANS.filter((eggs) => served >= eggs).length,
    goal: Number.POSITIVE_INFINITY,
    seconds: 7.5 - 5.9 * endlessPace(served),
    recipes: recipes.filter((recipe) => served >= ENDLESS_RECIPES[recipe.id]),
    flamesChange: served >= 20,
    good: hardest.good,
    perfect: hardest.perfect,
  };
}

export type News = { kind: "recipe"; recipe: Recipe } | { kind: "pans"; pans: number } | { kind: "flames" };

/** Lo que estrena un nivel, para anunciarlo antes de empezar. */
export function newsFor(level: number): News | null {
  if (level === 1) return null;
  const recipe = recipes.find((recipe) => recipe.fromLevel === level);
  if (recipe) return { kind: "recipe", recipe };
  if ((level - 1) % LEVELS_PER_PAN === 0) return { kind: "pans", pans: levelConfig(level).pans };
  return level === 4 ? { kind: "flames" } : null;
}

/** Lo que estrena el modo infinito al llegar a tantos huevos servidos. */
export function endlessNews(served: number): News | null {
  const before = endlessConfig(served - 1);
  const now = endlessConfig(served);
  if (now.pans > before.pans) return { kind: "pans", pans: now.pans };
  if (now.recipes.length > before.recipes.length) return { kind: "recipe", recipe: now.recipes[now.recipes.length - 1] };
  return now.flamesChange && !before.flamesChange ? { kind: "flames" } : null;
}

const UNLOCKED_KEY = "sarten:nivel";
type Store = Pick<Storage, "getItem" | "setItem">;

export function readUnlocked(store: Store) {
  const saved = Math.floor(Number(store.getItem(UNLOCKED_KEY)));
  return saved >= 1 ? Math.min(saved, LAST_LEVEL) : 1;
}

/** Superar un nivel abre el siguiente. Devuelve el último abierto. */
export function unlockAfter(store: Store, level: number) {
  const unlocked = Math.min(LAST_LEVEL, Math.max(readUnlocked(store), level + 1));
  store.setItem(UNLOCKED_KEY, String(unlocked));
  return unlocked;
}
