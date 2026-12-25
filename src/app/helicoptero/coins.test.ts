import { expect, test } from "vitest";
import { addCoins, coinsFor, readCoins } from "./coins";

function fakeStorage(initial?: string) {
  let value = initial ?? null;
  return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) } as unknown as Storage;
}

test("2 puntos son 1 moneda", () => {
  expect([0, 1, 2, 3, 4, 21].map(coinsFor)).toEqual([0, 0, 1, 1, 2, 10]);
});

test("el saldo se acumula y se conserva", () => {
  const storage = fakeStorage();
  addCoins(storage, 1);
  expect(addCoins(storage, 2)).toBe(3);
  expect(readCoins(storage)).toBe(3);
});

test.each(["hola", "-5", "1.5", "Infinity"])("un saldo guardado no válido (%s) cuenta como 0", (value) => {
  expect(readCoins(fakeStorage(value))).toBe(0);
});
