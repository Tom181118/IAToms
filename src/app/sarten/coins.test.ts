import { expect, test } from "vitest";
import { earnCoins, readCoins } from "./coins";

function createStore(saved?: string) {
  const data = new Map<string, string>(saved === undefined ? [] : [["sarten:monedas", saved]]);
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

test("un huevo vale una moneda y se van acumulando", () => {
  const store = createStore();
  expect(readCoins(store)).toBe(0);
  expect(earnCoins(store, 1)).toBe(1);
  expect(earnCoins(store, 3)).toBe(4);
  expect(readCoins(store)).toBe(4);
});

test.each(["", "abc", "-5", "Infinity"])("un valor guardado no válido (%s) cuenta como cero", (saved) => {
  expect(readCoins(createStore(saved))).toBe(0);
});
