import { drawAirport, parkedOn } from "./scenes";
import type { Level } from "./levels";
import { SCREEN_WIDTH } from "./sky";
import { COLORS } from "./sprites";
import type { Vehicle } from "./vehicles";

/** Aterrizaje al completar un nivel. Todo depende solo de `age` (segundos desde que se llega a la meta). */
export const LANDING_SECONDS = 4.4;
/** Mientras se cierra el telón aún se ve el nivel; después, el aeropuerto. */
export const CURTAIN_SECONDS = 1.1;
const CURTAIN_MOVE = 0.35;
const TOUCHDOWN = 2.9;
const STOP = 4.1;

const TOUCH_X = 58;
const PARK_X = 92;

const progressOf = (age: number, from: number, to: number) => Math.min(1, Math.max(0, (age - from) / (to - from)));

/** Dónde está la nave: baja planeando, levanta el morro, toca la pista y rueda hasta parar. */
export function landingPose(ship: Vehicle, age: number) {
  const floor = parkedOn(ship);
  const fall = progressOf(age, CURTAIN_SECONDS, TOUCHDOWN);
  if (fall < 1) {
    const tilt: -1 | 0 | 1 = fall < 0.6 ? 1 : fall < 0.75 ? 0 : -1;
    return { x: Math.round(-45 + (TOUCH_X + 45) * fall), y: Math.round(floor - (floor - 45) * (1 - fall) ** 1.6), tilt };
  }
  const roll = 1 - (1 - progressOf(age, TOUCHDOWN, STOP)) ** 2;
  return { x: Math.round(TOUCH_X + (PARK_X - TOUCH_X) * roll), y: floor, tilt: 0 as const };
}

/** Volver a despegar: acelera por la pista, levanta el vuelo y el telón devuelve al nivel. */
export const TAKEOFF_CURTAIN_SECONDS = 2.2;
export const TAKEOFF_SECONDS = TAKEOFF_CURTAIN_SECONDS + CURTAIN_MOVE;
const LIFTOFF = 0.8;

export function takeoffPose(ship: Vehicle, age: number) {
  const climb = Math.max(0, age - LIFTOFF);
  return {
    x: Math.round(PARK_X + 26 * age ** 2),
    y: Math.round(parkedOn(ship) - 90 * climb ** 1.4),
    tilt: climb > 0 ? (-1 as const) : (0 as const),
  };
}

/** Humo de las ruedas al tocar la pista. */
function drawSmoke(ctx: CanvasRenderingContext2D, ship: Vehicle, age: number) {
  const time = age - TOUCHDOWN;
  if (time < 0 || time > 0.7) return;
  const floor = parkedOn(ship) + ship.rows.length - ship.center.y;
  for (let i = 0; i < 7; i++) {
    const size = Math.max(1, Math.round(5 - time * 6 + (i % 3)));
    ctx.fillStyle = i % 2 ? COLORS.white : COLORS.gray;
    ctx.fillRect(Math.round(TOUCH_X - i * 5 * (0.5 + time * 2)), Math.round(floor - size - time * (4 + (i % 4) * 4)), size, size);
  }
}

/** Telón negro para cambiar entre el nivel y el aeropuerto. Está cerrado del todo en `closedAt`. */
export function drawCurtain(ctx: CanvasRenderingContext2D, top: number, rows: number, age: number, closedAt: number) {
  const closed = 1 - Math.min(1, Math.abs(age - closedAt) / CURTAIN_MOVE);
  if (closed <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.black;
  const middle = Math.round(rows / 2);
  const height = Math.ceil((middle * closed) / 8) * 8;
  ctx.fillRect(0, 0, SCREEN_WIDTH, height);
  ctx.fillRect(0, rows - height, SCREEN_WIDTH, height);
  ctx.setTransform(1, 0, 0, 1, 0, top);
}

export function drawLanding(ctx: CanvasRenderingContext2D, top: number, level: Level, ship: Vehicle, time: number, age: number) {
  drawAirport(ctx, top, level, ship, time, landingPose(ship, age));
  drawSmoke(ctx, ship, age);
}

export function drawTakeoff(ctx: CanvasRenderingContext2D, top: number, level: Level, ship: Vehicle, time: number, age: number) {
  drawAirport(ctx, top, level, ship, time, takeoffPose(ship, age));
}
