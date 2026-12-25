import { GROUND, HELI_X, type World } from "./engine";
import { drawExplosion, shakeY } from "./explosion";
import { drawJungle, drawOverhang } from "./jungle";
import type { Level } from "./levels";
import { drawObstacle } from "./obstacles";
import {
  BLEED_BOTTOM,
  BLEED_TOP,
  drawClouds,
  drawSky,
  drawSunAndMoon,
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

/** Bloques sueltos que pasan con el suelo, para que la tierra de abajo no quede lisa. */
function drawSpecks(ctx: CanvasRenderingContext2D, distance: number, from: number, colors: string[]) {
  const scroll = toScreen(distance);
  const first = Math.floor(scroll / 15);
  for (let i = first - 1; i <= first + SCREEN_WIDTH / 15 + 1; i++) {
    for (let row = 0; row < 8; row++) {
      const pick = (i * 7 + row * 13 + ((i * row) % 5)) % 11;
      if (pick > 5) continue;
      ctx.fillStyle = colors[pick % colors.length];
      ctx.fillRect(i * 15 - scroll + ((pick * 5) % 9), from + row * 14 + pick, 3 + (pick % 4), 2 + (pick % 2));
    }
  }
}

function drawGrass(ctx: CanvasRenderingContext2D, distance: number) {
  ctx.fillStyle = COLORS.brown;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, SCREEN_HEIGHT - GROUND_Y + BLEED_BOTTOM);
  ctx.fillStyle = "#382000";
  ctx.fillRect(0, GROUND_Y + 34, SCREEN_WIDTH, SCREEN_HEIGHT + BLEED_BOTTOM);
  drawSpecks(ctx, distance, GROUND_Y + 16, [COLORS.bronze, "#201000", "#704010"]);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, 1);
  ctx.fillStyle = COLORS.leaf;
  ctx.fillRect(0, GROUND_Y + 1, SCREEN_WIDTH, 5);
  for (let x = -(toScreen(distance) % 12); x < SCREEN_WIDTH; x += 12) {
    ctx.fillStyle = COLORS.leafLight;
    ctx.fillRect(x, GROUND_Y + 1, 5, 1);
    ctx.fillStyle = COLORS.leaf;
    ctx.fillRect(x + 3, GROUND_Y + 6, 4, 3);
    ctx.fillStyle = COLORS.leafDark;
    ctx.fillRect(x + 8, GROUND_Y + 5, 3, 3);
  }
}

function drawGround(ctx: CanvasRenderingContext2D, distance: number) {
  ctx.fillStyle = COLORS.brickDark;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, SCREEN_HEIGHT - GROUND_Y + BLEED_BOTTOM);
  drawSpecks(ctx, distance, GROUND_Y + 32, [COLORS.brick, COLORS.night]);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, 24);
  ctx.fillStyle = COLORS.steel;
  ctx.fillRect(0, GROUND_Y + 1, SCREEN_WIDTH, 2);
  ctx.fillRect(0, GROUND_Y + 22, SCREEN_WIDTH, 4);
  ctx.fillStyle = COLORS.yellow;
  for (let x = -(toScreen(distance) % 20); x < SCREEN_WIDTH; x += 20) ctx.fillRect(x, GROUND_Y + 11, 10, 2);
}

/** `top`: filas visibles por encima de la zona de juego. `start`: nave con la que se empezó. `crashAge`: segundos desde el choque. `calm`: sin sacudida ni destello, para quien pide menos movimiento. */
export function draw(
  ctx: CanvasRenderingContext2D,
  top: number,
  world: World,
  level: Level,
  start: Vehicle,
  time: number,
  crashAge: number,
  calm: boolean,
) {
  const frame = Math.floor(time * 20);
  ctx.setTransform(1, 0, 0, 1, 0, top + (world.crashed && !calm ? shakeY(crashAge) : 0));

  const inJungle = level.id === "selva";
  const sky = skyAt(world.elapsed);
  drawSky(ctx, sky, frame);
  drawSunAndMoon(ctx, world.elapsed, frame);
  drawClouds(ctx, sky, world.distance);
  if (inJungle) drawJungle(ctx, sky, world.distance, frame);
  else drawSkyline(ctx, sky, world.distance);
  for (const { kind, x, center, gap, removed } of world.towers) {
    if (removed) continue;
    const upper = toScreen(center - gap / 2);
    const bottom = toScreen(center + gap / 2);
    drawObstacle(ctx, kind, toScreen(x), upper, upper + BLEED_TOP, -1, frame);
    drawObstacle(ctx, kind, toScreen(x), bottom, GROUND_Y - bottom, 1, frame);
  }
  if (inJungle) {
    drawGrass(ctx, world.distance);
    drawOverhang(ctx, world.distance);
  } else drawGround(ctx, world.distance);

  const x = toScreen(HELI_X);
  const y = toScreen(world.y);
  const vehicle = shipFor(level.fleet, world.score, start);
  if (world.crashed) {
    drawExplosion(ctx, x, y, crashAge, vehicle.debris);
    if (!calm && crashAge < 0.07) {
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(0, -BLEED_TOP, SCREEN_WIDTH, SCREEN_HEIGHT + BLEED_TOP + BLEED_BOTTOM);
    }
  } else {
    const changing = world.sinceScore < 0.6 && shipFor(level.fleet, world.score - 1, start) !== vehicle;
    const glow = changing && !calm && Math.floor(world.sinceScore * 10) % 2 === 0;
    drawVehicle(ctx, vehicle, x, y, world.velocity < -120 ? -1 : world.velocity > 220 ? 1 : 0, frame, glow);
  }
}
