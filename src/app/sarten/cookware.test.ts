import { expect, test } from "vitest";
import { earnCoins, readCoins } from "./coins";
import { type Cookware, cookwares, readOwned, readSelected, takeCookware } from "./cookware";
import { act, createWorld, judge, STEP, step } from "./engine";
import { LAST_LEVEL, unlockAfter } from "./levels";

const [iron, steel, ceramic, professional] = cookwares;
const half = () => 0.5;

function createStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

test("los precios son 25, 75 y 150 monedas", () => {
  expect([steel, ceramic, professional].map(({ id, price }) => [id, price])).toEqual([["acero", 25], ["ceramica", 75], ["profesional", 150]]);
});

test("se compra una vez, se usa enseguida y es para siempre", () => {
  const store = createStore();
  unlockAfter(store, 5);
  expect(readSelected(store)).toBe(iron);
  earnCoins(store, 24);
  expect(takeCookware(store, steel)).toBe("no-coins");
  expect(readCoins(store)).toBe(24);
  earnCoins(store, 3);
  expect(takeCookware(store, steel)).toBe("bought");
  expect(readCoins(store)).toBe(2);
  expect(readSelected(store)).toBe(steel);
  expect(takeCookware(store, iron)).toBe("selected");
  expect(takeCookware(store, steel)).toBe("selected");
  expect(readCoins(store)).toBe(2);
  expect(readOwned(store)).toEqual([iron, steel]);
});

test("cada sartén se puede comprar al llegar a su nivel, no antes", () => {
  for (const [cookware, level] of [[steel, 6], [ceramic, 11], [professional, 16]] as const) {
    const store = createStore();
    earnCoins(store, 200);
    unlockAfter(store, level - 2);
    expect(takeCookware(store, cookware)).toBe("locked");
    expect(readCoins(store)).toBe(200);
    unlockAfter(store, level - 1);
    expect(takeCookware(store, cookware)).toBe("bought");
  }
});

test("quien ya tenía una sartén la conserva aunque no haya llegado a su nivel", () => {
  const store = createStore();
  store.setItem("sarten:compradas", "hierro,profesional");
  expect(takeCookware(store, professional)).toBe("selected");
  expect(readSelected(store)).toBe(professional);
});

test("no se puede usar una sartén que no se ha comprado", () => {
  const store = createStore();
  store.setItem("sarten:en-uso", "profesional");
  expect(readSelected(store)).toBe(iron);
});

/** Segundos hasta el punto perfecto y segundos que dura. */
function timings(cookware: Cookware, level: number) {
  const world = createWorld(level, 0, cookware, half);
  const [pan] = world.pans;
  let before = 0;
  let during = 0;
  while (pan.phase !== "leaving") {
    if (pan.phase === "cooking") {
      const verdict = judge(pan.cooked, world.config);
      if (verdict === "perfect") during += STEP;
      else if (during === 0) before += STEP;
    }
    // Fuego medio fijo: aquí solo se compara la sartén.
    pan.flameFor = 9;
    step(world, half);
  }
  return { before, during };
}

test.each([1, LAST_LEVEL])("en el nivel %i cada sartén cocina más rápido y aguanta más el punto perfecto", (level) => {
  const all = cookwares.map((cookware) => timings(cookware, level));
  for (let i = 1; i < all.length; i++) {
    expect(all[i].before).toBeLessThan(all[i - 1].before);
    expect(all[i].during).toBeGreaterThan(all[i - 1].during);
    expect(all[0].before / all[i].before).toBeCloseTo(cookwares[i].speed, 1);
    expect(all[i].during / all[0].during).toBeCloseTo(cookwares[i].hold, 1);
  }
});

test.each(cookwares.map((cookware) => [cookware.id, cookware] as const))("el último nivel se puede superar con la de %s", (_id, cookware) => {
  const world = createWorld(LAST_LEVEL, 0, cookware, half);
  for (let i = 0; i < 300 / STEP && world.status === "playing"; i++) {
    world.pans.forEach((pan, index) => judge(pan.cooked, world.config) === "perfect" && act(world, index));
    step(world, half);
  }
  expect(world.status).toBe("won");
});
