import { CITY_KINDS, halfWidthAt, type Kind, TOWER_WIDTH } from "./shapes";

/** Reglas del juego, sin dibujo ni navegador. Unidades: píxeles lógicos y segundos. */
export const WIDTH = 360;
export const HEIGHT = 560;
export const GROUND = 530;
export const HELI_X = 90;
export const STEP = 1 / 120;

const HALF_W = 20;
const HALF_H = 11;
const GRAVITY = 1300;
const LIFT = -380;
const MARGIN = 60;

export type Tower = { kind: Kind; x: number; center: number; gap: number; passed: boolean; removed: boolean };
export type World = {
  /** Obstáculos que pueden salir en este nivel. */
  kinds: readonly Kind[];
  y: number;
  velocity: number;
  distance: number;
  /** Segundos de vuelo. */
  elapsed: number;
  score: number;
  crashed: boolean;
  /** Segundos desde el último punto. */
  sinceScore: number;
  /** Segundos que quedan sin obstáculos. */
  clearFor: number;
  towers: Tower[];
};

export const createWorld = (kinds: readonly Kind[] = CITY_KINDS): World => ({
  kinds,
  y: HEIGHT * 0.42,
  velocity: 0,
  distance: 0,
  elapsed: 0,
  score: 0,
  crashed: false,
  sinceScore: 0,
  clearFor: 0,
  towers: [],
});

export function lift(world: World) {
  world.velocity = LIFT;
}

const HALF_TOWER = TOWER_WIDTH / 2;

/** ¿Toca el helicóptero un obstáculo cuya punta sobrepasa en `depth`? */
function hits(tower: Tower, depth: number) {
  const distance = Math.abs(tower.x + HALF_TOWER - HELI_X);
  for (let d = Math.max(0, depth - HALF_H * 2); d < depth; d += 2) {
    if (distance < halfWidthAt(tower.kind, d) + HALF_W) return true;
  }
  return false;
}

/** Sube rápido al principio y sigue apretando cada vez más despacio, sin volverse imposible. */
export function difficulty(score: number) {
  const progress = 1 - Math.exp(-score / 30);
  const speed = 130 + 130 * progress;
  return {
    speed,
    gap: 185 - 60 * progress,
    maxShift: 60 + 50 * progress,
    // A más velocidad, más separación: así siempre da tiempo a maniobrar.
    spacing: Math.max(225, 100 + speed * 0.75),
  };
}

/** Quita los obstáculos durante un tiempo. Al pasar por donde estaban se sigue puntuando. */
export function clearTowers(world: World, seconds: number) {
  world.clearFor = seconds;
  for (const tower of world.towers) tower.removed = true;
}

/** Continúa tras un choque, con los puntos que había y sin lo que quedaba en pantalla. */
export function revive(world: World) {
  world.crashed = false;
  world.y = HEIGHT * 0.42;
  world.velocity = 0;
  for (const tower of world.towers) {
    tower.removed = true;
    tower.passed = true;
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function nextTower(world: World, random: () => number): Tower {
  const last = world.towers.at(-1);
  const { gap, maxShift, spacing } = difficulty(world.score);
  const min = MARGIN + gap / 2;
  const max = GROUND - MARGIN - gap / 2;
  const target = min + random() * (max - min);
  // Limita el salto entre huecos para que siempre se pueda pasar.
  const center = last ? clamp(target, last.center - maxShift, last.center + maxShift) : target;
  // No repite ninguno de los que aún están en pantalla.
  const kinds = world.kinds.filter((kind) => !world.towers.some((tower) => tower.kind === kind));
  return {
    kind: kinds[Math.min(Math.floor(random() * kinds.length), kinds.length - 1)],
    x: last ? last.x + spacing : WIDTH + 80,
    center: clamp(center, min, max),
    gap,
    passed: false,
    removed: world.clearFor > 0,
  };
}

/** Avanza la partida `STEP` segundos. */
export function step(world: World, random: () => number = Math.random) {
  if (world.crashed) return;

  const dx = difficulty(world.score).speed * STEP;
  world.distance += dx;
  world.elapsed += STEP;
  world.sinceScore += STEP;
  world.clearFor = Math.max(0, world.clearFor - STEP);
  world.velocity += GRAVITY * STEP;
  world.y += world.velocity * STEP;
  if (world.y < HALF_H) {
    world.y = HALF_H;
    world.velocity = 0;
  }

  for (const tower of world.towers) tower.x -= dx;
  if (world.towers[0] && world.towers[0].x < -TOWER_WIDTH) world.towers.shift();
  while ((world.towers.at(-1)?.x ?? 0) < WIDTH) world.towers.push(nextTower(world, random));

  for (const tower of world.towers) {
    // Arriba y abajo son simétricos: basta con mirar cuánto se sale del hueco.
    if (!tower.removed && hits(tower, Math.abs(world.y - tower.center) + HALF_H - tower.gap / 2)) world.crashed = true;
    if (!tower.passed && tower.x + TOWER_WIDTH < HELI_X - HALF_W) {
      tower.passed = true;
      world.score += 1;
      world.sinceScore = 0;
    }
  }
  if (world.y > GROUND - HALF_H) world.crashed = true;
}
