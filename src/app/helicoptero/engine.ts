/** Reglas del juego, sin dibujo ni navegador. Unidades: píxeles lógicos y segundos. */
export const WIDTH = 360;
export const HEIGHT = 560;
export const GROUND = 530;
export const HELI_X = 90;
export const TOWER_WIDTH = 56;
export const STEP = 1 / 120;

const HALF_W = 20;
const HALF_H = 11;
const GRAVITY = 1300;
const LIFT = -380;
const MARGIN = 60;

const KINDS = ["building", "radio", "tree"] as const;
export type Kind = (typeof KINDS)[number];

export type Tower = { kind: Kind; x: number; center: number; gap: number; passed: boolean };
export type World = {
  y: number;
  velocity: number;
  distance: number;
  score: number;
  crashed: boolean;
  towers: Tower[];
};

export const createWorld = (): World => ({
  y: HEIGHT * 0.42,
  velocity: 0,
  distance: 0,
  score: 0,
  crashed: false,
  towers: [],
});

export function lift(world: World) {
  world.velocity = LIFT;
}

const HALF_TOWER = TOWER_WIDTH / 2;

/** Mitad del ancho de un obstáculo a cierta distancia de su punta. La usan el choque y el dibujo. */
export function halfWidthAt(kind: Kind, depth: number) {
  if (kind === "building") return HALF_TOWER;
  if (kind === "radio") return depth < 24 ? 2 : Math.min(26, 6 + Math.floor((depth - 24) / 20) * 2);
  if (depth < 6) return 14;
  if (depth < 16) return 22;
  if (depth < 64) return HALF_TOWER;
  return depth < 74 ? 20 : 8;
}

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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function nextTower(world: World, random: () => number): Tower {
  const last = world.towers.at(-1);
  const { gap, maxShift, spacing } = difficulty(world.score);
  const min = MARGIN + gap / 2;
  const max = GROUND - MARGIN - gap / 2;
  const target = min + random() * (max - min);
  // Limita el salto entre huecos para que siempre se pueda pasar.
  const center = last ? clamp(target, last.center - maxShift, last.center + maxShift) : target;
  // Nunca dos seguidos iguales.
  const kinds = KINDS.filter((kind) => kind !== last?.kind);
  return {
    kind: kinds[Math.min(Math.floor(random() * kinds.length), kinds.length - 1)],
    x: last ? last.x + spacing : WIDTH + 80,
    center: clamp(center, min, max),
    gap,
    passed: false,
  };
}

/** Avanza la partida `STEP` segundos. */
export function step(world: World, random: () => number = Math.random) {
  if (world.crashed) return;

  const dx = difficulty(world.score).speed * STEP;
  world.distance += dx;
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
    if (hits(tower, Math.abs(world.y - tower.center) + HALF_H - tower.gap / 2)) world.crashed = true;
    if (!tower.passed && tower.x + TOWER_WIDTH < HELI_X - HALF_W) {
      tower.passed = true;
      world.score += 1;
    }
  }
  if (world.y > GROUND - HALF_H) world.crashed = true;
}
