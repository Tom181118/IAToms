import { expect, test } from "vitest";
import { addCompleted, goalOf, isUnlocked, levels, readCompleted, readLevel, saveLevel } from "./levels";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage;
}
const [city, jungle] = levels;

test("la Selva se desbloquea al completar la Ciudad dos veces", () => {
  const storage = fakeStorage();
  expect(isUnlocked(storage, city)).toBe(true);
  expect(isUnlocked(storage, jungle)).toBe(false);
  addCompleted(storage, city);
  expect(isUnlocked(storage, jungle)).toBe(false);
  addCompleted(storage, city);
  expect(readCompleted(storage, city)).toBe(2);
  expect(isUnlocked(storage, jungle)).toBe(true);
});

test("quien ya jugaba en la Selva vuelve a la Ciudad hasta desbloquearla", () => {
  const storage = fakeStorage();
  saveLevel(storage, jungle);
  expect(readLevel(storage)).toBe(city);
  addCompleted(storage, city);
  addCompleted(storage, city);
  expect(readLevel(storage)).toBe(jungle);
});

test("la Ciudad se completa al llegar al F-22", () => {
  expect(goalOf(city)).toBe(110);
});
