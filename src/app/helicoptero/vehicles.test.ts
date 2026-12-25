import { expect, test } from "vitest";
import { difficulty } from "./engine";
import { levels } from "./levels";
import { vehicleAt } from "./vehicles";

const names = {
  ciudad: ["Helicóptero", "Autogyro", "Cessna", "Jet privado", "F-22"],
  bosque: ["UH-79", "Cessna", "Grand Caravan EX", "B-29", "C-17"],
};

test.each(levels)("$name: las naves salen en orden, cada una más rápida, y la primera es gratis", ({ id, fleet }) => {
  const seen = Array.from({ length: 100 }, (_, score) => vehicleAt(fleet, score).name);
  expect([...new Set(seen)]).toEqual(names[id]);
  const speeds = fleet.map((vehicle) => difficulty(vehicle.from).speed);
  expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  expect(fleet[0].price).toBe(0);
});

test("los dibujos solo usan colores conocidos", () => {
  for (const { fleet } of levels) for (const { rows } of fleet) for (const row of rows) expect(row).toMatch(/^[TtYyDWGSLKRBOo.]+$/);
});

test("cada nave tiene su propio identificador", () => {
  const ids = levels.flatMap(({ fleet }) => fleet.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
});
