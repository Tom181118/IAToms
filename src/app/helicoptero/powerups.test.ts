import { expect, test } from "vitest";
import { addCoins, readCoins } from "./coins";
import { clearTowers, createWorld, revive, STEP, step } from "./engine";
import { buyPowerUp, powerUps, readStock, spendPowerUp } from "./powerups";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage;
}

test("cuestan 60, 50 y 70 monedas", () => {
  expect(powerUps.map(({ id, price }) => [id, price])).toEqual([["life", 60], ["clear", 50], ["double", 70]]);
});

test("se compran, se acumulan y se gastan", () => {
  const storage = fakeStorage();
  const [life] = powerUps;
  addCoins(storage, 130);
  expect(buyPowerUp(storage, life)).toBe(true);
  expect(buyPowerUp(storage, life)).toBe(true);
  expect(buyPowerUp(storage, life)).toBe(false);
  expect(readCoins(storage)).toBe(10);
  expect(readStock(storage).life).toBe(2);
  expect([1, 2, 3].map(() => spendPowerUp(storage, "life"))).toEqual([true, true, false]);
});

/** Avanza manteniendo la altura, sin esquivar nada. */
function glide(world: ReturnType<typeof createWorld>, seconds: number) {
  for (let i = 0; i < seconds / STEP && !world.crashed; i++) {
    world.y = 40;
    world.velocity = 0;
    step(world);
  }
}

test("sin edificios: 20 segundos a salvo, sumando puntos, y luego vuelven", () => {
  const world = createWorld();
  clearTowers(world, 20);
  glide(world, 20);
  expect(world.crashed).toBe(false);
  expect(world.score).toBeGreaterThan(5);
  for (let i = 0; i < 10 && !world.crashed; i++) glide(world, 1);
  expect(world.crashed || world.towers.some((tower) => !tower.removed)).toBe(true);
});

test("la vida extra conserva los puntos y deja el camino libre", () => {
  const world = createWorld();
  clearTowers(world, 20);
  glide(world, 15);
  const { score } = world;
  world.crashed = true;
  revive(world);
  expect(world.crashed).toBe(false);
  glide(world, 1);
  expect(world.crashed).toBe(false);
  expect(world.score).toBe(score);
});
