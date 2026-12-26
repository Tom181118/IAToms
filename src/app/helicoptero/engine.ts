import { CITY_KINDS, halfWidthAt, type Kind, TOWER_WIDTH } from "./shapes";

/** Reglas del juego, sin dibujo ni navegador. Unidades: píxeles lógicos y segundos. */
export const WIDTH = 360;
export const HEIGHT = 560;
export const GROUND = 530;
export const HELI_X = 90;
export const STEP = 1 / 120;

export type Hitbox = { halfWidth: number; halfHeight: number };
export const DEFAULT_HITBOX: Hitbox = { halfWidth: 20, halfHeight: 11 };

const GRAVITY = 1300;
const LIFT = -380;
const MARGIN = 60;

/** Velocidad del nivel: con la que empieza y a la que se acerca sin llegar nunca. */
export type Pace = { start: number; top: number };
export const CITY_PACE: Pace = { start: 130, top: 260 };
export const JUNGLE_PACE: Pace = { start: 185, top: 340 };

export type Tower = { kind: Kind; x: number; center: number; gap: number; passed: boolean; removed: boolean };
export type World = {
  /** Obstáculos que pueden salir en este nivel. */
  kinds: readonly Kind[];
  pace: Pace;
  /** Tamaño de la nave actual. */
  hitbox: Hitbox;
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

export const createWorld = (kinds: readonly Kind[] = CITY_KINDS, pace = CITY_PACE): World => ({
  kinds,
  pace,
  hitbox: DEFAULT_HITBOX,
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

/** ¿Toca la nave un obstáculo cuya punta sobrepasa en `depth`? */
function hits(tower: Tower, depth: number, { halfWidth, halfHeight }: Hitbox) {
  const distance = Math.abs(tower.x + HALF_TOWER - HELI_X);
  for (let d = Math.max(0, depth - halfHeight * 2); d < depth; d += 2) {
    if (distance < halfWidthAt(tower.kind, d) + halfWidth) return true;
  }
  return false;
}

/** Sube rápido al principio y sigue apretando cada vez más despacio, sin volverse imposible. */
export function difficulty(score: number, { start, top }: Pace = CITY_PACE) {
  const progress = 1 - Math.exp(-score / 30);
  const speed = start + (top - start) * progress;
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

/** Vuelo solo tras completar el nivel: sin obstáculos ni choques, la nave se endereza y sigue recto. */
export function glide(world: World) {
  world.crashed = false;
  world.velocity = 0;
  world.y += (HEIGHT * 0.42 - world.y) * 0.02;
  world.distance += difficulty(world.score, world.pace).speed * STEP;
  world.sinceScore += STEP;
  for (const tower of world.towers) tower.removed = true;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function nextTower(world: World, random: () => number): Tower {
  const last = world.towers.at(-1);
  const { gap, maxShift, spacing } = difficulty(world.score, world.pace);
  const min = MARGIN + gap / 2;
  const max = GROUND - MARGIN - gap / 2;
  const target = min + random() * (max - min);
  // Limita el salto entre huecos para que siempre se pueda pasar.
  const center = last ? clamp(target, last.center - maxShift, last.center + maxShift) : target;
  // No repite ninguno de los que aún están en pantalla.
  const kinds = world.kinds.filter((kind) => !world.towers.some((tower) => tower.kind === kind));
  return {
    kind: kinds[Math.min(Math.floor(random() * kinds.length), kinds.length - 1)],
    // Las naves largas tardan más en salir de un hueco: se les da ese espacio de más.
    x: last ? last.x + spacing + (world.hitbox.halfWidth - DEFAULT_HITBOX.halfWidth) * 2 : WIDTH + 80,
    center: clamp(center, min, max),
    gap,
    passed: false,
    removed: world.clearFor > 0,
  };
}

/** Avanza la partida `STEP` segundos. */
export function step(world: World, random: () => number = Math.random) {
  if (world.crashed) return;

  const { halfWidth, halfHeight } = world.hitbox;
  const dx = difficulty(world.score, world.pace).speed * STEP;
  world.distance += dx;
  world.elapsed += STEP;
  world.sinceScore += STEP;
  world.clearFor = Math.max(0, world.clearFor - STEP);
  world.velocity += GRAVITY * STEP;
  world.y += world.velocity * STEP;
  if (world.y < halfHeight) {
    world.y = halfHeight;
    world.velocity = 0;
  }

  for (const tower of world.towers) tower.x -= dx;
  if (world.towers[0] && world.towers[0].x < -TOWER_WIDTH) world.towers.shift();
  while ((world.towers.at(-1)?.x ?? 0) < WIDTH) world.towers.push(nextTower(world, random));

  for (const tower of world.towers) {
    // Arriba y abajo son simétricos: basta con mirar cuánto se sale del hueco.
    // Los ya superados no cuentan: al cambiar a una nave más larga, la cola podría rozarlos.
    const depth = Math.abs(world.y - tower.center) + halfHeight - tower.gap / 2;
    if (!tower.removed && !tower.passed && hits(tower, depth, world.hitbox)) world.crashed = true;
    if (!tower.passed && tower.x + TOWER_WIDTH < HELI_X - halfWidth) {
      tower.passed = true;
      world.score += 1;
      world.sinceScore = 0;
    }
  }
  if (world.y > GROUND - halfHeight) world.crashed = true;
}
