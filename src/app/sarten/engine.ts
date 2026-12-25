import { type Food, foods } from "./foods";

/** Reglas del juego, sin dibujo ni navegador. Tiempos en segundos; la cocción va de 0 (crudo) a 1 (quemado). */
export const STEP = 1 / 120;
export const LIVES = 3;
export const ENTER_SECONDS = 0.35;
export const FLIP_SECONDS = 0.6;
export const LEAVE_SECONDS = 0.55;

const FLAME_SPEED = { 1: 0.7, 2: 1, 3: 1.4 } as const;
export type Flame = keyof typeof FLAME_SPEED;

export type Verdict = "raw" | "good" | "perfect" | "burnt";
export type Phase = "entering" | "cooking" | "flipping" | "leaving";

export type World = {
  food: Food;
  /** Cocción de cada lado. */
  cooked: [number, number];
  /** Lado que está tocando la sartén. */
  side: 0 | 1;
  phase: Phase;
  /** Segundos en la fase actual. */
  phaseTime: number;
  flame: Flame;
  /** Segundos hasta que la estufa cambie de fuego. */
  flameFor: number;
  score: number;
  lives: number;
  /** Perfectos seguidos. */
  streak: number;
  served: number;
  /** Cómo salió el último toque. */
  verdict: Verdict | null;
  over: boolean;
};

const pick = <T>(items: readonly T[], random: () => number) => items[Math.min(Math.floor(random() * items.length), items.length - 1)];

export const createWorld = (): World => ({
  food: foods[0],
  cooked: [0, 0],
  side: 0,
  phase: "entering",
  phaseTime: 0,
  flame: 2,
  flameFor: 4,
  score: 0,
  lives: LIVES,
  streak: 0,
  served: 0,
  verdict: null,
  over: false,
});

/** Aprieta rápido al principio y luego cada vez más despacio, sin volverse imposible. */
export function difficulty(served: number) {
  const progress = 1 - Math.exp(-served / 12);
  const good = 0.3 - 0.1 * progress;
  const perfect = 0.11 - 0.04 * progress;
  const middle = 0.7;
  return {
    /** Segundos hasta quemarse con fuego medio. */
    seconds: 2.8 - 1.3 * progress,
    good: [middle - good / 2, middle + good / 2] as const,
    perfect: [middle - perfect / 2, middle + perfect / 2] as const,
  };
}

export function judge(cooked: number, served: number): Verdict {
  const { good, perfect } = difficulty(served);
  if (cooked < good[0]) return "raw";
  if (cooked > good[1]) return "burnt";
  return cooked >= perfect[0] && cooked <= perfect[1] ? "perfect" : "good";
}

/** Un perfecto vale 2, y cada perfecto seguido suma 1 más, hasta 5. */
export const pointsFor = (verdict: Verdict, streak: number) =>
  verdict === "perfect" ? Math.min(5, 1 + streak) : verdict === "good" ? 1 : 0;

function enter(world: World, phase: Phase) {
  world.phase = phase;
  world.phaseTime = 0;
}

function resolve(world: World, verdict: Verdict) {
  world.verdict = verdict;
  if (verdict === "raw" || verdict === "burnt") {
    world.streak = 0;
    world.lives -= 1;
    enter(world, "leaving");
    return;
  }
  world.streak = verdict === "perfect" ? world.streak + 1 : 0;
  world.score += pointsFor(verdict, world.streak);
  if (world.side === 0) {
    enter(world, "flipping");
  } else {
    world.served += 1;
    enter(world, "leaving");
  }
}

/** Voltea o sirve la comida. Devuelve el resultado, o `null` si no había nada que hacer. */
export function toss(world: World): Verdict | null {
  if (world.over || world.phase !== "cooking") return null;
  // La dificultad se lee antes de contar el plato: es la que se veía en pantalla.
  const verdict = judge(world.cooked[world.side], world.served);
  resolve(world, verdict);
  return verdict;
}

function turnKnob(world: World, random: () => number) {
  const others = ([1, 2, 3] as const).filter((flame) => flame !== world.flame);
  // Los primeros platos van a fuego medio para aprender.
  if (world.served >= 2) world.flame = pick(others, random);
  world.flameFor = 2 + random() * 2.5;
}

/** Avanza la partida `STEP` segundos. Devuelve "burnt" si la comida se quemó sola. */
export function step(world: World, random: () => number = Math.random): "burnt" | null {
  if (world.over) return null;
  world.phaseTime += STEP;

  if (world.phase === "cooking") {
    world.flameFor -= STEP;
    if (world.flameFor <= 0) turnKnob(world, random);
    const rate = (FLAME_SPEED[world.flame] * world.food.speed) / difficulty(world.served).seconds;
    const cooked = Math.min(1, world.cooked[world.side] + rate * STEP);
    world.cooked[world.side] = cooked;
    if (cooked >= 1) {
      resolve(world, "burnt");
      return "burnt";
    }
  } else if (world.phase === "entering" && world.phaseTime >= ENTER_SECONDS) {
    enter(world, "cooking");
  } else if (world.phase === "flipping" && world.phaseTime >= FLIP_SECONDS) {
    world.side = 1;
    enter(world, "cooking");
  } else if (world.phase === "leaving" && world.phaseTime >= LEAVE_SECONDS) {
    if (world.lives <= 0) {
      world.over = true;
      return null;
    }
    world.food = pick(foods.filter((food) => food !== world.food), random);
    world.cooked = [0, 0];
    world.side = 0;
    enter(world, "entering");
  }
  return null;
}
