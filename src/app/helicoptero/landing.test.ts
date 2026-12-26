import { expect, test } from "vitest";
import { createWorld, glide, step } from "./engine";
import { LANDING_SECONDS, landingPose, TAKEOFF_CURTAIN_SECONDS, takeoffPose } from "./landing";
import { levels } from "./levels";
import { SCREEN_WIDTH } from "./sky";

const ships = levels.flatMap(({ fleet }) => fleet);

test.each(ships)("$name baja sin rebotar, avanza siempre y acaba entera en la pista", (ship) => {
  let previous = landingPose(ship, 0);
  for (let age = 0; age <= LANDING_SECONDS; age += 1 / 60) {
    const pose = landingPose(ship, age);
    expect(pose.x).toBeGreaterThanOrEqual(previous.x);
    expect(pose.y).toBeGreaterThanOrEqual(previous.y);
    previous = pose;
  }
  expect(previous.tilt).toBe(0);
  const width = Math.max(...ship.rows.map((row) => row.length));
  expect(previous.x - ship.center.x).toBeGreaterThan(0);
  expect(previous.x - ship.center.x + width).toBeLessThan(SCREEN_WIDTH);
});

test("después de la meta la nave vuela sola y no puede chocar", () => {
  const world = createWorld();
  for (let i = 0; i < 200; i++) step(world);
  world.crashed = true;
  world.y = 500;
  for (let i = 0; i < 300; i++) glide(world);
  expect(world.crashed).toBe(false);
  expect(world.y).toBeLessThan(260);
});

test.each(ships)("$name despega desde donde se paró y sale de la pantalla antes de que se cierre el telón", (ship) => {
  expect(takeoffPose(ship, 0)).toEqual(landingPose(ship, LANDING_SECONDS));
  let previous = takeoffPose(ship, 0);
  for (let age = 0; age <= TAKEOFF_CURTAIN_SECONDS; age += 1 / 60) {
    const pose = takeoffPose(ship, age);
    expect(pose.x).toBeGreaterThanOrEqual(previous.x);
    expect(pose.y).toBeLessThanOrEqual(previous.y);
    previous = pose;
  }
  expect(previous.x - ship.center.x).toBeGreaterThan(SCREEN_WIDTH);
});
