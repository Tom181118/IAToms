import { expect, test } from "vitest";
import { cookwares } from "./cookware";
import { panAt } from "./draw";
import { recipes, toneOf } from "./eggs";
import { act, createWorld, judge, LIVES, mostCooked, pointsFor, STEP, step, type World } from "./engine";
import { LAST_LEVEL, levelConfig, readUnlocked, unlockAfter } from "./levels";
import { frequency } from "./notes";
import { bass, lead } from "./sound";

const half = () => 0.5;
const levels = Array.from({ length: LAST_LEVEL }, (_, i) => i + 1);

function run(world: World, until: (world: World) => boolean) {
  for (let i = 0; i < 300 / STEP; i++) {
    if (until(world)) return;
    step(world, half);
  }
  throw new Error("No se llegó a la condición");
}

const cookTo = (world: World, target: number) =>
  run(world, ({ pans: [pan] }) => pan.phase === "cooking" && pan.cooked >= target);

test("el nivel 1 empieza con huevo frito en una sola sartén", () => {
  const world = createWorld(1);
  expect(world.pans.map((pan) => pan.recipe.id)).toEqual(["frito"]);
  expect(world.config.recipes.map((recipe) => recipe.id)).toEqual(["frito"]);
});

test("hay una sartén más cada 5 niveles", () => {
  expect([1, 5, 6, 10, 11, 15, 16, 20].map((level) => levelConfig(level).pans)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
});

test("cada nivel cocina más rápido que el anterior", () => {
  for (const level of levels.slice(1)) {
    expect(levelConfig(level).seconds).toBeLessThan(levelConfig(level - 1).seconds);
  }
});

test("un huevo se voltea y luego se sirve", () => {
  const world = createWorld(1);
  cookTo(world, 0.68);
  expect(act(world, 0)).toBe("perfect");
  expect(world.pans[0].phase).toBe("acting");
  expect(act(world, 0)).toBeNull();
  cookTo(world, 0.68);
  expect(world.pans[0].stage).toBe(1);
  expect(act(world, 0)).toBe("perfect");
  expect(world).toMatchObject({ served: 1, score: 5, streak: 2, lives: LIVES });
});

test("tocar antes de tiempo quita una vida y trae otro huevo", () => {
  const world = createWorld(1);
  cookTo(world, 0.2);
  expect(act(world, 0)).toBe("raw");
  expect(world.lives).toBe(LIVES - 1);
  run(world, (w) => w.pans[0].phase === "entering");
  expect(world.pans[0]).toMatchObject({ stage: 0, cooked: 0, verdict: null });
});

test("sin tocar, todo se quema y se pierde el nivel", () => {
  const world = createWorld(1);
  run(world, (w) => w.status !== "playing");
  expect(world).toMatchObject({ status: "lost", lives: 0, score: 0 });
});

test.each(levels)("el nivel %i se puede superar sin fallos", (level) => {
  const world = createWorld(level, 0, cookwares[0], half);
  run(world, (w) => {
    w.pans.forEach((pan, i) => pan.cooked >= 0.68 && act(w, i));
    return w.status !== "playing";
  });
  expect(world).toMatchObject({ status: "won", lives: LIVES, served: world.config.goal });
});

test("siempre queda margen para acertar", () => {
  const { good, seconds } = levelConfig(LAST_LEVEL);
  expect(((good[1] - good[0]) * seconds) / 1.3).toBeGreaterThan(0.6);
});

test("la tecla única elige la sartén más hecha", () => {
  const world = createWorld(16, 0, cookwares[0], half);
  run(world, (w) => w.pans.every((pan) => pan.phase === "cooking"));
  world.pans[2].cooked = 0.95;
  expect(mostCooked(world)).toBe(2);
});

test("cada toque va a la sartén más cercana", () => {
  expect(panAt(1, 170, 10)).toBe(0);
  expect([panAt(4, 40, 100), panAt(4, 140, 100), panAt(4, 40, 200), panAt(4, 140, 200)]).toEqual([0, 1, 2, 3]);
});

test("el color cambia con la cocción y es distinto en cada receta", () => {
  const { good } = levelConfig(1);
  expect([0, 0.4, 0.68, 0.95].map((cooked) => toneOf(0, cooked, good))).toEqual([0, 1, 2, 4]);
  expect([0, 0.68, 0.95].map((cooked) => toneOf(1, cooked, good))).toEqual([2, 3, 4]);
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((value, i) => value - rgb(b)[i]));
  // Sin barra, cada cambio de color tiene que notarse a simple vista.
  for (const { colors } of recipes) {
    for (let tone = 1; tone < 5; tone++) expect(distance(colors.base[tone], colors.base[tone - 1])).toBeGreaterThan(70);
  }
  expect(new Set(recipes.map((recipe) => recipe.colors.base[3])).size).toBe(recipes.length);
});

test("la racha de perfectos suma hasta 5 puntos", () => {
  expect([1, 2, 3, 4, 9].map((streak) => pointsFor("perfect", streak))).toEqual([2, 3, 4, 5, 5]);
  expect(judge(0.95, levelConfig(1))).toBe("burnt");
});

test("superar un nivel abre el siguiente y nunca cierra los abiertos", () => {
  const data = new Map<string, string>();
  const store = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
  expect(readUnlocked(store)).toBe(1);
  expect(unlockAfter(store, 4)).toBe(5);
  expect(unlockAfter(store, 1)).toBe(5);
  expect(unlockAfter(store, LAST_LEVEL)).toBe(LAST_LEVEL);
});

test("la melodía y el bajo encajan y sus notas son válidas", () => {
  expect(lead.length).toBe(bass.length * 2);
  for (const note of [...lead, ...bass]) if (note !== "-") expect(frequency(note)).toBeGreaterThan(0);
});
