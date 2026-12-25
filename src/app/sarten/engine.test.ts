import { expect, test } from "vitest";
import { createWorld, difficulty, judge, LIVES, pointsFor, STEP, step, toss, type World } from "./engine";
import { bass, frequency, lead } from "./sound";

function run(world: World, until: (world: World) => boolean, random = () => 0.5) {
  for (let i = 0; i < 60 / STEP; i++) {
    if (until(world)) return;
    step(world, random);
  }
  throw new Error("No se llegó a la condición");
}

const cookTo = (world: World, target: number) =>
  run(world, (w) => w.phase === "cooking" && w.cooked[w.side] >= target);

test("un plato se voltea y luego se sirve", () => {
  const world = createWorld();
  cookTo(world, 0.7);
  expect(toss(world)).toBe("perfect");
  expect(world.phase).toBe("flipping");
  expect(toss(world)).toBeNull();
  cookTo(world, 0.7);
  expect(world.side).toBe(1);
  expect(toss(world)).toBe("perfect");
  expect(world).toMatchObject({ served: 1, score: 5, streak: 2, lives: LIVES });
});

test("tocar antes de tiempo quita una vida y cambia de comida", () => {
  const world = createWorld();
  const first = world.food;
  cookTo(world, 0.2);
  expect(toss(world)).toBe("raw");
  expect(world.lives).toBe(LIVES - 1);
  run(world, (w) => w.phase === "entering");
  expect(world.food).not.toBe(first);
  expect(world.cooked).toEqual([0, 0]);
});

test("sin tocar, todo se quema y la partida termina", () => {
  const world = createWorld();
  run(world, (w) => w.over);
  expect(world).toMatchObject({ lives: 0, score: 0, verdict: "burnt" });
});

test("el fuego no cambia hasta servir dos platos", () => {
  const world = createWorld();
  run(world, (w) => w.over);
  expect(world.flame).toBe(2);
  const later = { ...createWorld(), served: 2, flameFor: 0.1 };
  run(later, (w) => w.flame !== 2);
});

test("siempre queda margen para acertar", () => {
  const { good, perfect, seconds } = difficulty(10_000);
  // Peor caso: fuego alto y la comida más rápida.
  expect(((good[1] - good[0]) * seconds) / (1.4 * 1.25)).toBeGreaterThan(0.15);
  expect(perfect[1] - perfect[0]).toBeGreaterThan(0.05);
  expect(judge(0.7, 10_000)).toBe("perfect");
  expect(judge(0.95, 0)).toBe("burnt");
});

test("la racha de perfectos suma hasta 5 puntos", () => {
  expect([1, 2, 3, 4, 9].map((streak) => pointsFor("perfect", streak))).toEqual([2, 3, 4, 5, 5]);
  expect(pointsFor("good", 0)).toBe(1);
});

test("la melodía y el bajo encajan y sus notas son válidas", () => {
  expect(lead.length).toBe(bass.length * 2);
  for (const note of [...lead, ...bass]) if (note !== "-") expect(frequency(note)).toBeGreaterThan(0);
});
