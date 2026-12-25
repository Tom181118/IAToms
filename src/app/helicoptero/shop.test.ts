import { expect, test } from "vitest";
import { addCoins } from "./coins";
import { levels } from "./levels";
import { readGarage, spendShip, takeShip } from "./shop";
import { shipFor, vehicles } from "./vehicles";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage;
}
const [city, forest] = levels;
const [helicopter, autogyro, cessna, , f22] = vehicles;

test("se empieza solo con el helicóptero", () => {
  expect(readGarage(fakeStorage(), city)).toMatchObject({ coins: 0, owned: [helicopter], selected: helicopter });
});

test("comprar descuenta una sola vez y deja la nave elegida", () => {
  const storage = fakeStorage();
  addCoins(storage, autogyro.price + 3);
  expect(takeShip(storage, city, autogyro)).toBe("bought");
  expect(takeShip(storage, city, helicopter)).toBe("selected");
  expect(takeShip(storage, city, autogyro)).toBe("selected");
  expect(readGarage(storage, city)).toMatchObject({ coins: 3, owned: [helicopter, autogyro], selected: autogyro });
});

test("cada nave comprada sirve para una partida y luego se vuelve al helicóptero", () => {
  const storage = fakeStorage();
  addCoins(storage, autogyro.price * 2 + cessna.price);
  takeShip(storage, city, cessna);
  takeShip(storage, city, autogyro);
  spendShip(storage, city);
  expect(readGarage(storage, city)).toMatchObject({ owned: [helicopter, cessna], selected: helicopter });
  spendShip(storage, city);
  expect(readGarage(storage, city).owned).toEqual([helicopter, cessna]);
  expect(takeShip(storage, city, autogyro)).toBe("bought");
  expect(readGarage(storage, city).coins).toBe(0);
});

test("sin monedas suficientes no cambia nada", () => {
  const storage = fakeStorage();
  addCoins(storage, f22.price - 1);
  expect(takeShip(storage, city, f22)).toBe("too-expensive");
  expect(readGarage(storage, city)).toMatchObject({ coins: f22.price - 1, owned: [helicopter], selected: helicopter });
});

test("la nave elegida se mantiene hasta que toca una mejor", () => {
  expect(shipFor(vehicles, 0, cessna)).toBe(cessna);
  expect(shipFor(vehicles, cessna.from, cessna)).toBe(cessna);
  expect(shipFor(vehicles, f22.from, cessna)).toBe(f22);
  expect(shipFor(vehicles, autogyro.from, helicopter)).toBe(autogyro);
});

test("cada nivel guarda sus propias naves", () => {
  const storage = fakeStorage();
  const [uh79, , caravan] = forest.fleet;
  addCoins(storage, cessna.price + caravan.price);
  expect(readGarage(storage, forest).selected).toBe(uh79);
  takeShip(storage, city, cessna);
  takeShip(storage, forest, caravan);
  spendShip(storage, forest);
  expect(readGarage(storage, forest)).toMatchObject({ owned: [uh79], selected: uh79 });
  expect(readGarage(storage, city)).toMatchObject({ owned: [helicopter, cessna], selected: cessna });
});
