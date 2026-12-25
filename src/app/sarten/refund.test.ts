import { expect, test } from "vitest";
import { earnCoins, readCoins } from "./coins";
import { cookwares, readOwned, readSelected, takeCookware } from "./cookware";
import { unlockAfter } from "./levels";
import { powers, readStock } from "./powers";
import { refundCookware } from "./refund";

function createStore(saved: Record<string, string> = {}) {
  const data = new Map(Object.entries(saved));
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

test("devuelve las sartenes una sola vez y suma los poderes a los que ya había", () => {
  const store = createStore({ "sarten:compradas": "hierro,acero,ceramica,profesional", "sarten:en-uso": "profesional", "sarten:poder:pluma": "2", "sarten:monedas": "7" });
  expect(refundCookware(store)).toEqual({ pluma: 3, condimentos: 2, auto: 1 });
  expect(readOwned(store)).toEqual([cookwares[0]]);
  expect(readSelected(store)).toBe(cookwares[0]);
  expect(readStock(store)).toEqual({ pluma: 5, condimentos: 2, auto: 1 });
  expect(readCoins(store)).toBe(7);
  expect(refundCookware(store)).toBeNull();
  expect(readStock(store).pluma).toBe(5);
});

test.each([["acero", 10], ["ceramica", 30], ["profesional", 60]])("los poderes por la de %s valen las %i monedas que costó", (id, paid) => {
  const gifts = refundCookware(createStore({ "sarten:compradas": `hierro,${id}` }));
  expect(powers.reduce((sum, power) => sum + power.price * (gifts?.[power.id] ?? 0), 0)).toBe(paid);
});

test("quien no tenía sartenes no recibe nada, y lo que compre después se queda", () => {
  const store = createStore();
  expect(refundCookware(store)).toBeNull();
  earnCoins(store, 25);
  unlockAfter(store, 5);
  takeCookware(store, cookwares[1]);
  expect(refundCookware(store)).toBeNull();
  expect(readSelected(store)).toBe(cookwares[1]);
});
