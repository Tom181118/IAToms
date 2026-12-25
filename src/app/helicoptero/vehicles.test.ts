import { expect, test } from "vitest";
import { difficulty } from "./engine";
import { vehicleAt, vehicles } from "./vehicles";

test("las naves salen en orden y cada una va más rápido", () => {
  const seen = Array.from({ length: 100 }, (_, score) => vehicleAt(score).name);
  expect([...new Set(seen)]).toEqual(["Helicóptero", "Autogiro Cavalon", "Cessna", "Jet privado", "F-22"]);
  const speeds = vehicles.map((vehicle) => difficulty(vehicle.from).speed);
  expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
});

test("los dibujos solo usan colores conocidos", () => {
  for (const { rows } of vehicles) for (const row of rows) expect(row).toMatch(/^[TtYyDWGSLKR.]+$/);
});
