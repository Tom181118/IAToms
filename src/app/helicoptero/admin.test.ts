import { beforeEach, expect, test } from "vitest";
import { setAdminMode } from "./admin";
import { isUnlocked, levels, readLevel, saveLevel } from "./levels";
import { buyPowerUp, powerUps, readStock, spendPowerUp } from "./powerups";
import { readBest, saveBest } from "./record";
import { readGarage, spendShip, takeShip } from "./shop";

let data: Map<string, string>;
let storage: Storage;
beforeEach(() => {
  data = new Map();
  storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage;
});
const [city, jungle] = levels;

test("el modo administrador abre todo, no gasta nada y al salir todo vuelve a su sitio", () => {
  setAdminMode(storage, true);
  expect(levels.every((level) => isUnlocked(storage, level))).toBe(true);
  saveLevel(storage, jungle);
  expect(readLevel(storage)).toBe(jungle);
  for (const level of levels) {
    expect(readGarage(storage, level).owned).toEqual(level.fleet);
    const last = level.fleet[4];
    expect(takeShip(storage, level, last)).toBe("selected");
    spendShip(storage, level);
    expect(readGarage(storage, level).selected).toBe(last);
  }
  for (const powerUp of powerUps) {
    const before = readStock(storage)[powerUp.id];
    expect(before).toBeGreaterThan(0);
    expect(spendPowerUp(storage, powerUp.id)).toBe(true);
    expect(readStock(storage)[powerUp.id]).toBe(before);
    expect(buyPowerUp(storage, powerUp)).toBe(false);
  }
  setAdminMode(storage, false);
  expect(readLevel(storage)).toBe(city);
  expect(readGarage(storage, city)).toMatchObject({ coins: 0, owned: [city.fleet[0]], selected: city.fleet[0] });
  expect(readStock(storage)).toEqual({ life: 0, clear: 0, double: 0 });
});

test("el récord de cada nivel va aparte y solo sube", () => {
  expect(saveBest(storage, city, 12)).toBe(12);
  expect(saveBest(storage, city, 5)).toBe(12);
  expect(readBest(storage, jungle)).toBe(0);
});
