import { expect, test } from "vitest";
import { createWorld, difficulty, GROUND, HELI_X, lift, step } from "./engine";
import { CITY_KINDS, FOREST_KINDS, halfWidth, type Kind, TOWER_WIDTH } from "./shapes";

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

test("subir sin parar acaba chocando con un obstáculo", () => {
  const world = createWorld();
  for (let i = 0; i < 2000 && !world.crashed; i++) {
    lift(world);
    step(world, seeded(7));
  }
  expect(world.crashed).toBe(true);
});

test.each([
  ...[1, 42, 999, 123456].map((seed) => ["ciudad", seed, CITY_KINDS] as const),
  ...[1, 42, 999, 123456].map((seed) => ["bosque", seed, FOREST_KINDS] as const),
])("se puede jugar: un piloto automático pasa 200 obstáculos (%s, semilla %i)", (_, seed, kinds) => {
  const random = seeded(seed);
  const world = createWorld(kinds);
  for (let i = 0; i < 60_000 && world.score < 200 && !world.crashed; i++) {
    const next = world.towers.find((t) => t.x + TOWER_WIDTH > HELI_X - 20);
    if (next && world.y > next.center + 25 && world.velocity > -100) lift(world);
    if (!next && world.y > 280) lift(world);
    step(world, random);
  }
  expect(world.score).toBe(200);
});

test("la velocidad sube y los huecos se estrechan durante toda la partida", () => {
  for (const [before, after] of [[0, 5], [5, 20], [20, 50], [50, 100]]) {
    expect(difficulty(after).speed).toBeGreaterThan(difficulty(before).speed);
    expect(difficulty(after).gap).toBeLessThan(difficulty(before).gap);
  }
});

test.each([[CITY_KINDS], [FOREST_KINDS]])("salen todos los obstáculos del nivel y nunca dos iguales seguidos", (levelKinds) => {
  const random = seeded(5);
  const world = createWorld(levelKinds);
  const kinds: Kind[] = [];
  let last: unknown;
  for (let i = 0; i < 20_000; i++) {
    world.y = world.towers[0]?.center ?? world.y;
    world.velocity = 0;
    world.crashed = false;
    step(world, random);
    const newest = world.towers.at(-1);
    if (newest && newest !== last) kinds.push(newest.kind);
    last = newest;
  }
  expect(new Set(kinds)).toEqual(new Set(levelKinds));
  expect(kinds.every((kind, i) => kind !== kinds[i - 1])).toBe(true);
});

test.each<[Kind, boolean]>([
  ["building", true],
  ["radio", false],
  ["tree", false],
  ["shanghai", false],
  ["burj", false],
])("junto a la base de %s, chocar = %s", (kind, crashed) => {
  // El borde del helicóptero entra 6 px en el ancho total del obstáculo, lejos de su punta.
  const depth = kind === "tree" ? 120 : 40;
  const world = createWorld();
  world.y = 300;
  world.towers = [{ kind, x: HELI_X + 14, center: 300 - depth - 60, gap: 120, passed: false, removed: false }];
  step(world);
  expect(world.crashed).toBe(crashed);
});

test("ninguna silueta se sale del ancho del obstáculo", () => {
  for (const kind of [...CITY_KINDS, ...FOREST_KINDS]) {
    for (let row = 0; row < 280; row++) {
      expect(halfWidth[kind](row)).toBeGreaterThan(0);
      expect(halfWidth[kind](row)).toBeLessThanOrEqual(TOWER_WIDTH / 4);
    }
  }
});
