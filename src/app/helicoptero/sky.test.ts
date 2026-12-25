import { expect, test } from "vitest";
import { CYCLE_SECONDS, skyAt } from "./sky";

test("empieza de día, llega la noche y vuelve a amanecer", () => {
  const day = skyAt(0);
  const night = skyAt(27);
  expect(day.stars).toBe(0);
  expect(night.stars).toBe(1);
  expect(night.bands).not.toEqual(day.bands);
  expect(skyAt(CYCLE_SECONDS)).toEqual(day);
  expect(skyAt(CYCLE_SECONDS * 3 + 27)).toEqual(night);
});

test("en todo momento hay colores válidos", () => {
  for (let time = 0; time < CYCLE_SECONDS * 2; time += 0.1) {
    const { bands, cloud, skyline, windows } = skyAt(time);
    for (const color of [...bands, cloud, skyline, windows]) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  }
});
