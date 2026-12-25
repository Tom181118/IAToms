import { expect, test } from "vitest";
import { earnCoins, readCoins } from "./coins";
import { cookwares } from "./cookware";
import { act, createWorld, judge, revive, STEP, step, type World } from "./engine";
import { buyPower, type PowerId, powers, readSeasoned, readStock, saveSeasoned, SEASONED_EGGS, spendPower } from "./powers";

const half = () => 0.5;

function createStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

function run(world: World, play: (world: World) => void) {
  for (let i = 0; i < 300 / STEP && world.status === "playing"; i++) {
    play(world);
    step(world, half);
  }
}

const playPerfect = (stage?: 0 | 1) => (world: World) =>
  world.pans.forEach((pan, i) => {
    if ((stage === undefined || pan.stage === stage) && judge(pan.cooked, world.config) === "perfect") act(world, i);
  });

test("cuestan 10, 30 y 20 monedas, y se gastan al usarlos", () => {
  const prices = Object.fromEntries(powers.map(({ id, price }) => [id, price])) as Record<PowerId, number>;
  expect(prices).toEqual({ pluma: 10, auto: 30, condimentos: 20 });
  const store = createStore();
  earnCoins(store, 25);
  expect(buyPower(store, powers[1])).toBe(false);
  expect(buyPower(store, powers[0])).toBe(true);
  expect(buyPower(store, powers[0])).toBe(true);
  expect(readCoins(store)).toBe(5);
  expect(readStock(store).pluma).toBe(2);
  expect(spendPower(store, "pluma")).toBe(true);
  expect(readStock(store).pluma).toBe(1);
  expect(spendPower(store, "auto")).toBe(false);
});

test("los huevos condimentados que quedan se recuerdan", () => {
  const store = createStore();
  expect(readSeasoned(store)).toBe(0);
  saveSeasoned(store, 3);
  expect(readSeasoned(store)).toBe(3);
});

test("los condimentos dan doble moneda en 4 huevos y luego se acaban", () => {
  const world = createWorld(5, 0, cookwares[0], half);
  world.seasoned = SEASONED_EGGS;
  run(world, playPerfect());
  expect(world).toMatchObject({ status: "won", served: 7, seasoned: 0, coins: 4 * 2 + 3 });
});

test("un huevo arruinado no gasta condimentos", () => {
  const world = createWorld(1, 0, cookwares[0], half);
  world.seasoned = SEASONED_EGGS;
  run(world, () => {});
  expect(world).toMatchObject({ status: "lost", seasoned: SEASONED_EGGS, coins: 0 });
});

test("con servido automático basta con el primer paso, y siempre sale perfecto", () => {
  const world = createWorld(16, 0, cookwares[0], half);
  world.autoServe = true;
  run(world, playPerfect(0));
  expect(world).toMatchObject({ status: "won", lives: 3, coins: world.config.goal });
  // Dos perfectos por huevo servido, y quizá alguno más a medio hacer: la racha nunca se cortó.
  expect(world.streak).toBeGreaterThanOrEqual(world.config.goal * 2);
});

test("la pluma extra sigue el mismo nivel con lo que llevabas", () => {
  const world = createWorld(6, 0, cookwares[0], half);
  run(world, (w) => w.served < 2 && playPerfect()(w));
  expect(world.status).toBe("lost");
  const { score } = world;
  revive(world, half);
  expect(world).toMatchObject({ status: "playing", lives: 1, served: 2, score });
  expect(world.pans.every((pan) => pan.phase === "entering" && pan.cooked === 0)).toBe(true);
  run(world, playPerfect());
  expect(world.status).toBe("won");
});
