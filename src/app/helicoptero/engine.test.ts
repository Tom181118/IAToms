import { expect, test } from "vitest";
import { createWorld, GROUND, HELI_X, lift, step, TOWER_WIDTH } from "./engine";

/** Aleatorio con semilla para que las partidas se repitan igual. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

test("sin tocar, cae y choca con el suelo sin puntuar", () => {
  const world = createWorld();
  for (let i = 0; i < 600; i++) step(world);
  expect(world.crashed).toBe(true);
  expect(world.score).toBe(0);
  expect(world.y).toBeLessThan(GROUND);
});

test("tocar hace subir", () => {
  const world = createWorld();
  const start = world.y;
  lift(world);
  for (let i = 0; i < 20; i++) step(world);
  expect(world.y).toBeLessThan(start);
});

test("subir sin parar acaba chocando con un edificio", () => {
  const world = createWorld();
  for (let i = 0; i < 2000 && !world.crashed; i++) {
    lift(world);
    step(world, seeded(7));
  }
  expect(world.crashed).toBe(true);
});

test.each([1, 42, 999, 123456])("se puede jugar: un piloto automático pasa 100 edificios (semilla %i)", (seed) => {
  const random = seeded(seed);
  const world = createWorld();
  for (let i = 0; i < 40_000 && world.score < 100 && !world.crashed; i++) {
    const next = world.towers.find((t) => t.x + TOWER_WIDTH > HELI_X - 20);
    if (next && world.y > next.center + 25 && world.velocity > -100) lift(world);
    if (!next && world.y > 280) lift(world);
    step(world, random);
  }
  expect(world.score).toBe(100);
});
