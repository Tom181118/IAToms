import { GROUND, HELI_X, type World } from "./engine";
import { drawExplosion, shakeY } from "./explosion";
import type { Level } from "./levels";
import { drawObstacle } from "./obstacles";
import {
  BLEED,
  drawClouds,
  drawSky,
  drawSunAndMoon,
  mix,
  PIXEL_SCALE,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  type Sky,
  skyAt,
} from "./sky";
import { COLORS } from "./sprites";
import { drawVehicle, shipFor, type Vehicle } from "./vehicles";

const GROUND_Y = GROUND / PIXEL_SCALE;
const toScreen = (value: number) => Math.round(value / PIXEL_SCALE);

const SKYLINE = [45, 70, 35, 85, 55, 75, 40, 62];
const SKYLINE_WIDTH = 30;

function drawSkyline(ctx: CanvasRenderingContext2D, sky: Sky, distance: number) {
  const scroll = Math.floor((distance * 0.25) / PIXEL_SCALE);
  const first = Math.floor(scroll / SKYLINE_WIDTH);
  for (let i = first; i <= first + SCREEN_WIDTH / SKYLINE_WIDTH + 1; i++) {
    const height = SKYLINE[i % SKYLINE.length];
    const x = i * SKYLINE_WIDTH - scroll;
    ctx.fillStyle = sky.skyline;
    ctx.fillRect(x, GROUND_Y - height, SKYLINE_WIDTH - 3, height);
    ctx.fillStyle = sky.windows;
    for (let n = 0; n < 6; n++) ctx.fillRect(x + 4 + ((n * 11 + i * 5) % 20), GROUND_Y - height + 6 + n * 5, 2, 2);
  }
}

/** Dos filas de pinos a lo lejos; la de atrás, más clara y más lenta. */
function drawForest(ctx: CanvasRenderingContext2D, sky: Sky, distance: number) {
  for (const { speed, base, spacing, tint } of [
    { speed: 0.15, base: 62, spacing: 17, tint: 0.3 },
    { speed: 0.3, base: 34, spacing: 23, tint: 0.65 },
  ]) {
    const scroll = Math.floor((distance * speed) / PIXEL_SCALE);
    const color = mix(sky.skyline, COLORS.leafDark, tint);
    ctx.fillStyle = color;
    ctx.fillRect(0, GROUND_Y - base, SCREEN_WIDTH, base);
    const first = Math.floor(scroll / spacing) - 1;
    for (let i = first; i <= first + SCREEN_WIDTH / spacing + 3; i++) {
      const middle = i * spacing - scroll;
      const height = 30 + ((((i * 13) % 5) + 5) % 5) * 7;
      ctx.fillStyle = color;
      for (let row = 0; row < height; row++) {
        const half = 1 + Math.floor(row / 6) + Math.floor((row % 8) / 3);
        ctx.fillRect(middle - half, GROUND_Y - base - height + 14 + row, half * 2, 1);
      }
      // Luciérnagas de noche.
      if (sky.stars > 0.6 && i % 2 === 0) {
        ctx.fillStyle = sky.windows;
        ctx.fillRect(middle + 6, GROUND_Y - base + ((((i * 7) % 20) + 20) % 20), 1, 1);
      }
    }
  }
}

function drawGrass(ctx: CanvasRenderingContext2D, distance: number) {
  ctx.fillStyle = COLORS.brown;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, SCREEN_HEIGHT - GROUND_Y + BLEED);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, 1);
  ctx.fillStyle = COLORS.leaf;
  ctx.fillRect(0, GROUND_Y + 1, SCREEN_WIDTH, 4);
  for (let x = -(toScreen(distance) % 12); x < SCREEN_WIDTH; x += 12) {
    ctx.fillStyle = COLORS.leafLight;
    ctx.fillRect(x, GROUND_Y + 1, 5, 1);
    ctx.fillStyle = COLORS.leaf;
    ctx.fillRect(x + 3, GROUND_Y + 5, 4, 2);
    ctx.fillStyle = COLORS.bronze;
    ctx.fillRect(x + 8, GROUND_Y + 10, 2, 1);
  }
}

function drawGround(ctx: CanvasRenderingContext2D, distance: number) {
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, SCREEN_HEIGHT - GROUND_Y + BLEED);
  ctx.fillStyle = COLORS.steel;
  ctx.fillRect(0, GROUND_Y + 1, SCREEN_WIDTH, 2);
  ctx.fillStyle = COLORS.yellow;
  for (let x = -(toScreen(distance) % 20); x < SCREEN_WIDTH; x += 20) ctx.fillRect(x, GROUND_Y + 8, 10, 2);
}

/** `start`: nave con la que se empezó. `crashAge`: segundos desde el choque. `calm`: sin sacudida ni destello, para quien pide menos movimiento. */
export function draw(
  ctx: CanvasRenderingContext2D,
  world: World,
  level: Level,
  start: Vehicle,
  time: number,
  crashAge: number,
  calm: boolean,
) {
  const frame = Math.floor(time * 20);
  ctx.setTransform(1, 0, 0, 1, 0, world.crashed && !calm ? shakeY(crashAge) : 0);

  const sky = skyAt(world.elapsed);
  drawSky(ctx, sky, frame);
  drawSunAndMoon(ctx, world.elapsed, frame);
  drawClouds(ctx, sky, world.distance);
  if (level.id === "bosque") drawForest(ctx, sky, world.distance);
  else drawSkyline(ctx, sky, world.distance);
  for (const { kind, x, center, gap, removed } of world.towers) {
    if (removed) continue;
    const top = toScreen(center - gap / 2);
    const bottom = toScreen(center + gap / 2);
    drawObstacle(ctx, kind, toScreen(x), top, top + BLEED, -1, frame);
    drawObstacle(ctx, kind, toScreen(x), bottom, GROUND_Y - bottom, 1, frame);
  }
  if (level.id === "bosque") drawGrass(ctx, world.distance);
  else drawGround(ctx, world.distance);

  const x = toScreen(HELI_X);
  const y = toScreen(world.y);
  const vehicle = shipFor(level.fleet, world.score, start);
  if (world.crashed) {
    drawExplosion(ctx, x, y, crashAge, vehicle.debris);
    if (!calm && crashAge < 0.07) {
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(0, -BLEED, SCREEN_WIDTH, SCREEN_HEIGHT + BLEED * 2);
    }
  } else {
    const changing = world.sinceScore < 0.6 && shipFor(level.fleet, world.score - 1, start) !== vehicle;
    const glow = changing && !calm && Math.floor(world.sinceScore * 10) % 2 === 0;
    drawVehicle(ctx, vehicle, x, y, world.velocity < -120 ? -1 : world.velocity > 220 ? 1 : 0, frame, glow);
  }
}
