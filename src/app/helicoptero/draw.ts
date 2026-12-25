import { GROUND, HEIGHT, HELI_X, TOWER_WIDTH, WIDTH, type World } from "./engine";
import { drawExplosion, shakeY } from "./explosion";
import { COLORS, drawHelicopter } from "./sprites";

/** Cada píxel de la pantalla de 8 bits equivale a 2 unidades del motor. */
const PIXEL_SCALE = 2;
export const SCREEN_WIDTH = WIDTH / PIXEL_SCALE;
export const SCREEN_HEIGHT = HEIGHT / PIXEL_SCALE;

const GROUND_Y = GROUND / PIXEL_SCALE;
/** Se dibuja de más arriba y abajo para que la sacudida no enseñe los bordes. */
const BLEED = 8;

const toScreen = (value: number) => Math.round(value / PIXEL_SCALE);

const SKY = [
  { y: -BLEED, color: COLORS.night },
  { y: 95, color: COLORS.indigo },
  { y: 165, color: COLORS.purple },
  { y: 220, color: COLORS.orange },
];
const STARS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 67 + 11) % SCREEN_WIDTH, y: (i * 37 + 9) % 85 }));
const SKYLINE = [45, 70, 35, 85, 55, 75, 40, 62];
const SKYLINE_WIDTH = 30;

function drawSky(ctx: CanvasRenderingContext2D, frame: number) {
  SKY.forEach(({ y, color }, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, SCREEN_WIDTH, SCREEN_HEIGHT + BLEED - y);
    if (i === 0) return;
    // Tramado: mezcla dos colores alternando píxeles, cada vez más separados.
    for (let row = 1; row <= 3; row++) {
      for (let x = row % 2; x < SCREEN_WIDTH; x += 2 ** row) ctx.fillRect(x, y - row * 2, 1, 1);
    }
  });

  STARS.forEach((star, i) => {
    ctx.fillStyle = (Math.floor(frame / 8) + i) % 7 === 0 ? COLORS.steel : COLORS.white;
    ctx.fillRect(star.x, star.y, 1, 1);
  });

  ctx.fillStyle = COLORS.yellow;
  for (let row = -10; row <= 10; row++) {
    const half = Math.round(Math.sqrt(10.5 ** 2 - row ** 2));
    ctx.fillRect(38 - half, 48 + row, half * 2, 1);
  }
  ctx.fillStyle = COLORS.orange;
  ctx.fillRect(33, 43, 4, 3);
  ctx.fillRect(41, 50, 3, 3);
  ctx.fillRect(35, 53, 2, 2);
}

function drawSkyline(ctx: CanvasRenderingContext2D, distance: number) {
  const scroll = Math.floor((distance * 0.25) / PIXEL_SCALE);
  const first = Math.floor(scroll / SKYLINE_WIDTH);
  for (let i = first; i <= first + SCREEN_WIDTH / SKYLINE_WIDTH + 1; i++) {
    const height = SKYLINE[i % SKYLINE.length];
    const x = i * SKYLINE_WIDTH - scroll;
    ctx.fillStyle = COLORS.night;
    ctx.fillRect(x, GROUND_Y - height, SKYLINE_WIDTH - 3, height);
    ctx.fillStyle = COLORS.indigo;
    for (let n = 0; n < 6; n++) ctx.fillRect(x + 4 + ((n * 11 + i * 5) % 20), GROUND_Y - height + 6 + n * 5, 2, 2);
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, roofAtTop: boolean) {
  const width = TOWER_WIDTH / PIXEL_SCALE;
  const height = bottom - top;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, top, width, height);
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(x + 1, top, width - 2, height);
  ctx.fillStyle = COLORS.brickLight;
  ctx.fillRect(x + 1, top, 2, height);
  ctx.fillStyle = COLORS.brickDark;
  ctx.fillRect(x + width - 4, top, 3, height);

  const rows = Math.floor((height - 14) / 12);
  for (let row = 0; row < rows; row++) {
    const y = roofAtTop ? top + 12 + row * 12 : bottom - 18 - row * 12;
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(x + 4 + col * 7, y, 5, 7);
      ctx.fillStyle = (row * 5 + col * 3) % 4 === 0 ? COLORS.brickDark : COLORS.yellow;
      ctx.fillRect(x + 5 + col * 7, y + 1, 3, 5);
    }
  }

  const roof = roofAtTop ? top : bottom - 7;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 2, roof, width + 4, 7);
  ctx.fillStyle = COLORS.gray;
  ctx.fillRect(x - 1, roof + 1, width + 2, 5);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(x - 1, roof + 1, width + 2, 1);
  ctx.fillStyle = COLORS.steel;
  ctx.fillRect(x - 1, roof + 4, width + 2, 2);
}

function drawGround(ctx: CanvasRenderingContext2D, distance: number) {
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, GROUND_Y, SCREEN_WIDTH, SCREEN_HEIGHT - GROUND_Y + BLEED);
  ctx.fillStyle = COLORS.steel;
  ctx.fillRect(0, GROUND_Y + 1, SCREEN_WIDTH, 2);
  ctx.fillStyle = COLORS.yellow;
  for (let x = -(toScreen(distance) % 20); x < SCREEN_WIDTH; x += 20) ctx.fillRect(x, GROUND_Y + 8, 10, 2);
}

/** `crashAge`: segundos desde el choque. `calm`: sin sacudida ni destello, para quien pide menos movimiento. */
export function draw(ctx: CanvasRenderingContext2D, world: World, time: number, crashAge: number, calm: boolean) {
  const frame = Math.floor(time * 20);
  ctx.setTransform(1, 0, 0, 1, 0, world.crashed && !calm ? shakeY(crashAge) : 0);

  drawSky(ctx, frame);
  drawSkyline(ctx, world.distance);
  for (const { x, center, gap } of world.towers) {
    drawBuilding(ctx, toScreen(x), -BLEED, toScreen(center - gap / 2), false);
    drawBuilding(ctx, toScreen(x), toScreen(center + gap / 2), GROUND_Y, true);
  }
  drawGround(ctx, world.distance);

  const x = toScreen(HELI_X);
  const y = toScreen(world.y);
  if (world.crashed) {
    drawExplosion(ctx, x, y, crashAge);
    if (!calm && crashAge < 0.07) {
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(0, -BLEED, SCREEN_WIDTH, SCREEN_HEIGHT + BLEED * 2);
    }
  } else {
    drawHelicopter(ctx, x, y, world.velocity < -120 ? -1 : world.velocity > 220 ? 1 : 0, frame);
  }
}
