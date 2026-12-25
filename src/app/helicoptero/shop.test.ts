import { expect, test } from "vitest";
import { addCoins } from "./coins";
import { readGarage, spendShip, takeShip } from "./shop";
import { shipFor, vehicles } from "./vehicles";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage;
}
const [helicopter, autogyro, cessna, , f22] = vehicles;

test("se empieza solo con el helicóptero", () => {
  expect(readGarage(fakeStorage())).toMatchObject({ coins: 0, owned: [helicopter], selected: helicopter });
});

test("comprar descuenta una sola vez y deja la nave elegida", () => {
  const storage = fakeStorage();
  addCoins(storage, autogyro.price + 3);
  expect(takeShip(storage, autogyro)).toBe("bought");
  expect(takeShip(storage, helicopter)).toBe("selected");
  expect(takeShip(storage, autogyro)).toBe("selected");
  expect(readGarage(storage)).toMatchObject({ coins: 3, owned: [helicopter, autogyro], selected: autogyro });
});

test("cada nave comprada sirve para una partida y luego se vuelve al helicóptero", () => {
  const storage = fakeStorage();
  addCoins(storage, autogyro.price * 2 + cessna.price);
  takeShip(storage, cessna);
  takeShip(storage, autogyro);
  spendShip(storage);
  expect(readGarage(storage)).toMatchObject({ owned: [helicopter, cessna], selected: helicopter });
  spendShip(storage);
  expect(readGarage(storage).owned).toEqual([helicopter, cessna]);
  expect(takeShip(storage, autogyro)).toBe("bought");
  expect(readGarage(storage).coins).toBe(0);
});

test("sin monedas suficientes no cambia nada", () => {
  const storage = fakeStorage();
  addCoins(storage, f22.price - 1);
  expect(takeShip(storage, f22)).toBe("too-expensive");
  expect(readGarage(storage)).toMatchObject({ coins: f22.price - 1, owned: [helicopter], selected: helicopter });
});

test("la nave elegida se mantiene hasta que toca una mejor", () => {
  expect(shipFor(0, cessna)).toBe(cessna);
  expect(shipFor(cessna.from, cessna)).toBe(cessna);
  expect(shipFor(f22.from, cessna)).toBe(f22);
  expect(shipFor(autogyro.from, helicopter)).toBe(autogyro);
});
