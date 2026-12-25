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
const SPACING = 250;
const MARGIN = 60;
const MAX_SHIFT = 110;

export type Tower = { x: number; center: number; gap: number; passed: boolean };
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function nextTower(world: World, random: () => number): Tower {
  const last = world.towers.at(-1);
  const gap = Math.max(130, 175 - world.score * 1.5);
  const min = MARGIN + gap / 2;
  const max = GROUND - MARGIN - gap / 2;
  const target = min + random() * (max - min);
  // Limita el salto entre huecos para que siempre se pueda pasar.
  const center = last ? clamp(target, last.center - MAX_SHIFT, last.center + MAX_SHIFT) : target;
  return { x: last ? last.x + SPACING : WIDTH + 80, center: clamp(center, min, max), gap, passed: false };
}

/** Avanza la partida `STEP` segundos. */
export function step(world: World, random: () => number = Math.random) {
  if (world.crashed) return;

  const dx = Math.min(210, 140 + world.score * 2) * STEP;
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
    const overlaps = HELI_X + HALF_W > tower.x && HELI_X - HALF_W < tower.x + TOWER_WIDTH;
    if (overlaps && Math.abs(world.y - tower.center) > tower.gap / 2 - HALF_H) world.crashed = true;
    if (!tower.passed && tower.x + TOWER_WIDTH < HELI_X - HALF_W) {
      tower.passed = true;
      world.score += 1;
    }
  }
  if (world.y > GROUND - HALF_H) world.crashed = true;
}
