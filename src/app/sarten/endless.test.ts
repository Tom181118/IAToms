import { expect, test } from "vitest";
import { cookwares } from "./cookware";
import { act, canRevive, createEndlessWorld, createWorld, LIVES, revive, STEP, step, type World } from "./engine";
import { endlessConfig, endlessNews, endlessTempo } from "./levels";
import { bars, swingSeconds } from "./lounge";

const half = () => 0.5;
const upTo = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Juega sin fallar hasta que se cumpla la condición. */
function playUntil(world: World, until: (world: World) => boolean) {
  for (let i = 0; i < 900 / STEP; i++) {
    if (until(world)) return;
    world.pans.forEach((pan, index) => pan.cooked >= 0.68 && act(world, index));
    step(world, half);
  }
  throw new Error("No se llegó a la condición");
}

test("la dificultad sube con cada huevo y nunca deja de subir", () => {
  for (const served of upTo(400).slice(1)) {
    const [before, now] = [endlessConfig(served - 1), endlessConfig(served)];
    expect(now.seconds).toBeLessThan(before.seconds);
    expect(now.pans).toBeGreaterThanOrEqual(before.pans);
    expect(now.good[1] - now.good[0]).toBeLessThanOrEqual(before.good[1] - before.good[0]);
  }
  expect([0, 5, 15, 30, 400].map((served) => endlessConfig(served).pans)).toEqual([1, 2, 3, 4, 4]);
});

test("cada novedad se anuncia una vez y no coinciden", () => {
  const news = upTo(100).slice(1).flatMap((served) => endlessNews(served) ?? []);
  expect(news.map((item) => (item.kind === "recipe" ? item.recipe.id : item.kind === "pans" ? item.pans : item.kind))).toEqual([
    "revuelto", 2, "tortilla", 3, "flames", 4,
  ]);
});

test("sigue sin fin mientras no falles y va sumando sartenes", () => {
  const world = createEndlessWorld(cookwares[0], half);
  playUntil(world, (w) => w.served >= 5);
  // El último huevo aún vuela al plato: la estufa cambia cuando aterriza.
  expect(world.pans).toHaveLength(1);
  playUntil(world, (w) => w.pans.length === 2);
  expect(world.pans.every((pan) => pan.phase === "entering" && pan.cooked === 0)).toBe(true);
  expect(world.news).toEqual({ kind: "pans", pans: 2 });
  playUntil(world, (w) => w.served >= 100);
  expect(world).toMatchObject({ status: "playing", lives: LIVES, coins: world.served });
  expect(world.pans).toHaveLength(4);
});

test("acaba sin plumas y solo deja usar una pluma extra", () => {
  const lose = (world: World) => {
    for (let i = 0; i < 300 / STEP && world.status === "playing"; i++) step(world, half);
    expect(world.status).toBe("lost");
  };
  const world = createEndlessWorld(cookwares[0], half);
  lose(world);
  expect(canRevive(world)).toBe(true);
  revive(world, half);
  expect(world).toMatchObject({ status: "playing", lives: 1 });
  lose(world);
  expect(canRevive(world)).toBe(false);
  // En los niveles se pueden seguir usando todas las que tengas.
  const level = createWorld(1, 0, cookwares[0], half);
  lose(level);
  revive(level, half);
  lose(level);
  expect(canRevive(level)).toBe(true);
});

test("la música acelera con cada huevo servido, a la par que la cocción", () => {
  for (const served of upTo(400).slice(1)) expect(endlessTempo(served)).toBeGreaterThan(endlessTempo(served - 1));
  expect(endlessTempo(0)).toBe(88);
  expect(endlessTempo(400)).toBeLessThan(198);
});

test("cada compás del jazz está completo y el swing no altera el pulso", () => {
  for (const bar of bars) {
    expect([bar.chord.length, bar.bass.length, bar.melody.length]).toEqual([4, 4, 8]);
    expect([...bar.chord, ...bar.bass]).not.toContain(null);
  }
  for (const bpm of [88, 140, 198]) {
    expect(swingSeconds(0, bpm) + swingSeconds(1, bpm)).toBeCloseTo(60 / bpm);
    expect(swingSeconds(0, bpm)).toBeGreaterThan(swingSeconds(1, bpm));
  }
});
