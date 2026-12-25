import { difficulty, ENTER_SECONDS, type Flame, FLIP_SECONDS, LEAVE_SECONDS, type World } from "./engine";
import { type Food, shade } from "./foods";

export const SCREEN_WIDTH = 180;
export const SCREEN_HEIGHT = 280;

const PAN_X = 78;
const PAN_Y = 162;
const STOVE_Y = 192;
export const METER = { x: 18, y: 58, width: 144, height: 9 };

type Ctx = CanvasRenderingContext2D;

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Elipse sin suavizado, fila a fila. */
function ellipse(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry: number) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    rect(ctx, color, cx - half, cy + y, half * 2, 1);
  }
}

function drawKitchen(ctx: Ctx, time: number) {
  rect(ctx, "#2038a0", 0, 0, SCREEN_WIDTH, STOVE_Y);
  for (let y = 0; y < STOVE_Y; y += 16) {
    rect(ctx, "#182878", 0, y, SCREEN_WIDTH, 1);
    for (let x = (y / 16) % 2 ? 0 : 12; x < SCREEN_WIDTH; x += 24) rect(ctx, "#182878", x, y, 1, 16);
  }
  // Ventana de noche
  rect(ctx, "#503000", 10, 82, 38, 42);
  rect(ctx, "#10105c", 13, 85, 32, 36);
  rect(ctx, "#fcf0a8", 32, 90, 7, 7);
  rect(ctx, "#10105c", 30, 89, 5, 5);
  for (const [x, y, beat] of [[18, 92, 0], [23, 108, 1], [39, 112, 2]]) {
    rect(ctx, Math.floor(time * 1.5 + beat) % 3 ? "#fcfcfc" : "#6888fc", x, y, 1, 1);
  }
  rect(ctx, "#503000", 28, 85, 2, 36);
  rect(ctx, "#a86020", 7, 123, 44, 3);
  // Estante con especias
  rect(ctx, "#a86020", 124, 106, 48, 3);
  rect(ctx, "#503000", 124, 109, 48, 1);
  for (const [x, color] of [[128, "#d82800"], [139, "#00a800"], [150, "#f8b800"], [161, "#940084"]] as const) {
    rect(ctx, "#bcbcbc", x, 93, 7, 3);
    rect(ctx, color, x, 96, 7, 10);
    rect(ctx, "#fcfcfc", x + 1, 99, 5, 3);
  }
}

function drawFlames(ctx: Ctx, flame: Flame, time: number) {
  const height = [0, 6, 10, 15][flame];
  for (let i = 0; i < 9; i++) {
    const flicker = Math.floor(time * 12 + i * 1.7) % 3;
    const h = height + flicker;
    const x = PAN_X - 36 + i * 8;
    rect(ctx, flame === 3 ? "#d82800" : "#0078f8", x, STOVE_Y - 2 - h, 6, h);
    rect(ctx, flame === 3 ? "#f8b800" : "#58d8fc", x + 1, STOVE_Y - 2 - h * 0.65, 4, h * 0.65);
    rect(ctx, "#fcfcfc", x + 2, STOVE_Y - 2 - h * 0.3, 2, h * 0.3);
  }
}

function drawStove(ctx: Ctx, flame: Flame, time: number) {
  rect(ctx, "#0b0b14", 0, STOVE_Y - 2, SCREEN_WIDTH, 2);
  rect(ctx, "#fcfcfc", 0, STOVE_Y, SCREEN_WIDTH, 3);
  rect(ctx, "#bcbcbc", 0, STOVE_Y + 3, SCREEN_WIDTH, 25);
  rect(ctx, "#7c7c8c", 0, STOVE_Y + 26, SCREEN_WIDTH, 2);
  // Perillas: la grande marca el fuego actual
  for (const x of [22, 46, 134, 158]) {
    ellipse(ctx, "#0b0b14", x, STOVE_Y + 14, 6, 6);
    rect(ctx, "#bcbcbc", x - 1, STOVE_Y + 9, 2, 5);
  }
  ellipse(ctx, "#0b0b14", 90, STOVE_Y + 14, 9, 9);
  const [dx, dy] = { 1: [-5, 0], 2: [0, -5], 3: [5, 0] }[flame];
  rect(ctx, flame === 3 ? "#f87858" : "#fcfcfc", 90 + dx - 1, STOVE_Y + 14 + dy - 1, 3, 3);
  for (const level of [1, 2, 3]) {
    rect(ctx, level <= flame ? (flame === 3 ? "#d82800" : "#0078f8") : "#7c7c8c", 104 + level * 5, STOVE_Y + 18 - level * 3, 3, level * 3);
  }
  // Horno
  rect(ctx, "#d82800", 0, STOVE_Y + 28, SCREEN_WIDTH, 60);
  rect(ctx, "#fcfcfc", 24, STOVE_Y + 34, 132, 4);
  rect(ctx, "#7c7c8c", 24, STOVE_Y + 38, 132, 1);
  rect(ctx, "#0b0b14", 30, STOVE_Y + 46, 120, 34);
  rect(ctx, Math.floor(time * 3) % 2 ? "#a83800" : "#983000", 34, STOVE_Y + 50, 112, 26);
  rect(ctx, "#f87858", 34, STOVE_Y + 72, 112, 4);
  for (let x = 42; x < 146; x += 10) rect(ctx, "#503000", x, STOVE_Y + 60, 2, 12);
  rect(ctx, "#503000", 34, STOVE_Y + 60, 112, 1);
}

function drawPan(ctx: Ctx, y: number) {
  // Mango
  rect(ctx, "#0b0b14", PAN_X + 40, y - 5, 54, 9);
  rect(ctx, "#a86020", PAN_X + 52, y - 4, 41, 6);
  rect(ctx, "#e0b878", PAN_X + 52, y - 4, 41, 2);
  rect(ctx, "#0b0b14", PAN_X + 86, y - 2, 3, 2);
  // Cuerpo
  ellipse(ctx, "#0b0b14", PAN_X, y + 8, 40, 9);
  ellipse(ctx, "#34343c", PAN_X, y + 4, 44, 11);
  ellipse(ctx, "#8c8c9c", PAN_X, y, 47, 12);
  ellipse(ctx, "#18181f", PAN_X, y, 44, 10);
  ellipse(ctx, "#2c2c36", PAN_X, y + 1, 38, 8);
}

/** `turn` va de 1 (cara de arriba) a -1 (dada la vuelta). */
function drawFood(ctx: Ctx, food: Food, top: number, bottom: number, cx: number, cy: number, turn: number) {
  const [rx, ry] = food.size;
  const visible = turn >= 0 ? top : bottom;
  const under = turn >= 0 ? bottom : top;
  const scale = Math.max(0.15, Math.abs(turn));
  const half = Math.max(1, Math.round(ry * scale));
  const layer = (depth: number, edge: boolean) => {
    for (let y = -half; y <= half; y++) {
      for (let x = -rx; x <= rx; x++) {
        const kind = food.pixel(x / (rx + 0.5), y / (half + 0.5));
        if (!kind) continue;
        const color = edge ? shade(food.base, under) : kind === "fixed" ? food.fixed : shade(food[kind], visible);
        rect(ctx, color, cx + x, cy + y + depth, 1, 1);
      }
    }
  };
  // El borde deja ver cómo va el lado que toca la sartén.
  layer(3, true);
  layer(0, false);
}

function drawSmoke(ctx: Ctx, cooked: number, time: number) {
  if (cooked < 0.35) return;
  const color = cooked > 0.85 ? "#3c3c48" : "#d8e0f0";
  for (let i = 0; i < 4; i++) {
    const rise = (time * 0.9 + i / 4) % 1;
    const size = 2 + Math.round(rise * 3);
    rect(ctx, color, PAN_X - 24 + i * 15 + Math.round(Math.sin(rise * 9 + i) * 3), PAN_Y - 16 - rise * 34, size, size);
  }
}

function drawMeter(ctx: Ctx, world: World) {
  const { x, y, width, height } = METER;
  const { good, perfect } = difficulty(world.served);
  const band = (color: string, from: number, to: number) => {
    const left = Math.round(from * width);
    rect(ctx, color, x + left, y, Math.round(to * width) - left, height);
  };
  rect(ctx, "#fcfcfc", x - 3, y - 3, width + 6, height + 6);
  rect(ctx, "#0b0b14", x - 1, y - 1, width + 2, height + 2);
  band("#6888fc", 0, good[0]);
  band("#00a800", good[0], good[1]);
  band("#f8b800", perfect[0], perfect[1]);
  band("#d82800", good[1], 1);
  const marker = x + Math.round(world.cooked[world.side] * (width - 1));
  rect(ctx, "#0b0b14", marker - 2, y - 5, 5, height + 10);
  rect(ctx, "#fcfcfc", marker - 1, y - 4, 3, height + 8);
}

export function drawGame(ctx: Ctx, world: World, time: number) {
  drawKitchen(ctx, time);
  drawStove(ctx, world.flame, time);
  drawFlames(ctx, world.flame, time);

  const { phase, phaseTime, side, cooked, food } = world;
  const cooking = phase === "cooking";
  // La sartén se levanta un poco al lanzar.
  const kick = phase === "flipping" || phase === "leaving" ? Math.max(0, 1 - phaseTime / 0.2) * 5 : 0;
  const panY = PAN_Y - Math.round(kick);
  const top = cooked[side === 0 ? 1 : 0];
  const bottom = cooked[side];
  const rest = panY - 3;

  if (phase === "leaving") {
    const t = Math.min(1, phaseTime / LEAVE_SECONDS);
    const failed = world.verdict === "raw" || world.verdict === "burnt";
    // Lo servido sale por la derecha; lo que se echó a perder, por la izquierda.
    const x = PAN_X + (failed ? -1 : 1) * t * 150;
    drawPan(ctx, panY);
    drawFood(ctx, food, top, bottom, Math.round(x), Math.round(rest - Math.sin(t * Math.PI * 0.8) * 60), 1);
    return drawMeter(ctx, world);
  }

  drawPan(ctx, panY);
  if (phase === "flipping") {
    const t = Math.min(1, phaseTime / FLIP_SECONDS);
    drawFood(ctx, food, top, bottom, PAN_X, Math.round(rest - Math.sin(t * Math.PI) * 62), Math.cos(t * Math.PI));
  } else {
    const fall = phase === "entering" ? 1 - Math.min(1, phaseTime / ENTER_SECONDS) : 0;
    const bubble = cooking && Math.floor(time * 10) % 4 === 0 ? 1 : 0;
    drawFood(ctx, food, top, bottom, PAN_X, Math.round(rest - fall * fall * 200) - bubble, 1);
  }
  if (cooking) drawSmoke(ctx, bottom, time);
  drawMeter(ctx, world);
}

/** Portada: la sartén voltea comida sola. */
export function drawTitle(ctx: Ctx, menu: readonly Food[], time: number) {
  drawKitchen(ctx, time);
  drawStove(ctx, 2, time);
  drawFlames(ctx, 2, time);
  const cycle = time / 1.6;
  const food = menu[Math.floor(cycle) % menu.length];
  const t = Math.min(1, (cycle % 1) * 2);
  drawPan(ctx, PAN_Y);
  drawFood(ctx, food, 0, 0.7, PAN_X, Math.round(PAN_Y - 3 - Math.sin(t * Math.PI) * 50), Math.cos(t * Math.PI));
}
