import { difficulty, ENTER_SECONDS, type Flame, FLIP_SECONDS, LEAVE_SECONDS, type World } from "./engine";
import { type Food, shade } from "./foods";

/** La cocina vista desde arriba. */
export const SCREEN_WIDTH = 180;
export const SCREEN_HEIGHT = 280;

const PAN_X = 74;
const PAN_Y = 156;
const PAN_R = 46;
const PLATE_X = 153;
const PLATE_Y = 199;
const STOVE_Y = 78;
const PANEL_Y = 226;
export const METER = { x: 18, y: 58, width: 144, height: 9 };

type Ctx = CanvasRenderingContext2D;

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Círculo sin suavizado, fila a fila. */
function disc(ctx: Ctx, color: string, cx: number, cy: number, r: number) {
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt((r + 0.5) ** 2 - y * y));
    rect(ctx, color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

function drawBurner(ctx: Ctx, x: number, y: number, r: number) {
  disc(ctx, "#7c7c8c", x, y, r + 2);
  disc(ctx, "#34343c", x, y, r);
  disc(ctx, "#5c5c6c", x, y, Math.round(r * 0.45));
  disc(ctx, "#18181f", x, y, Math.round(r * 0.25));
  // Parrilla
  rect(ctx, "#0b0b14", x - r - 4, y - 1, r * 2 + 9, 3);
  rect(ctx, "#0b0b14", x - 1, y - r - 4, 3, r * 2 + 9);
}

function drawKnob(ctx: Ctx, x: number, r: number, dx: number, dy: number, color: string) {
  disc(ctx, "#7c7c8c", x, PANEL_Y + 15, r + 1);
  disc(ctx, "#0b0b14", x, PANEL_Y + 14, r);
  disc(ctx, "#34343c", x, PANEL_Y + 14, r - 3);
  rect(ctx, color, x + dx - 1, PANEL_Y + 14 + dy - 1, 3, 3);
}

function drawStove(ctx: Ctx, flame: Flame) {
  // Encimera de azulejos
  rect(ctx, "#2038a0", 0, 0, SCREEN_WIDTH, STOVE_Y);
  for (let y = 0; y < STOVE_Y; y += 18) rect(ctx, "#182878", 0, y, SCREEN_WIDTH, 1);
  for (let x = 0; x < SCREEN_WIDTH; x += 18) rect(ctx, "#182878", x, 0, 1, STOVE_Y);
  // Superficie de la estufa
  rect(ctx, "#0b0b14", 0, STOVE_Y - 2, SCREEN_WIDTH, 2);
  rect(ctx, "#bcbcbc", 0, STOVE_Y, SCREEN_WIDTH, PANEL_Y - STOVE_Y);
  rect(ctx, "#fcfcfc", 0, STOVE_Y, SCREEN_WIDTH, 2);
  rect(ctx, "#a4a4b0", 4, STOVE_Y + 6, SCREEN_WIDTH - 8, PANEL_Y - STOVE_Y - 11);
  drawBurner(ctx, PLATE_X, 112, 16);
  drawBurner(ctx, PAN_X, PAN_Y, 50);
  // Plato para servir
  disc(ctx, "#7c7c8c", PLATE_X + 1, PLATE_Y + 2, 22);
  disc(ctx, "#fcfcfc", PLATE_X, PLATE_Y, 22);
  disc(ctx, "#6888fc", PLATE_X, PLATE_Y, 19);
  disc(ctx, "#fcfcfc", PLATE_X, PLATE_Y, 18);
  disc(ctx, "#d8e0f0", PLATE_X, PLATE_Y, 14);
  // Panel de perillas
  rect(ctx, "#0b0b14", 0, PANEL_Y - 1, SCREEN_WIDTH, 1);
  rect(ctx, "#d82800", 0, PANEL_Y, SCREEN_WIDTH, SCREEN_HEIGHT - PANEL_Y);
  rect(ctx, "#f87858", 0, PANEL_Y, SCREEN_WIDTH, 2);
  for (const x of [20, 46, 134, 160]) drawKnob(ctx, x, 7, 0, -4, "#bcbcbc");
  // La perilla grande marca el fuego actual
  const [dx, dy] = { 1: [-6, 0], 2: [0, -6], 3: [6, 0] }[flame];
  drawKnob(ctx, 86, 10, dx, dy, flame === 3 ? "#f8b800" : "#58d8fc");
  for (const level of [1, 2, 3]) {
    rect(ctx, "#0b0b14", 97 + level * 5, PANEL_Y + 18 - level * 4, 4, level * 4 + 1);
    if (level <= flame) rect(ctx, flame === 3 ? "#f8b800" : "#58d8fc", 98 + level * 5, PANEL_Y + 19 - level * 4, 2, level * 4 - 1);
  }
}

/** Las llamas asoman alrededor de la sartén. */
function drawFlames(ctx: Ctx, flame: Flame, time: number) {
  const reach = [0, 3, 7, 12][flame];
  const [outer, inner] = flame === 3 ? ["#d82800", "#f8b800"] : ["#0078f8", "#58d8fc"];
  const count = 28;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const length = reach + (Math.floor(time * 12 + i * 1.7) % 3);
    for (let d = 0; d <= length; d++) {
      const size = d > length * 0.6 ? 2 : 5;
      const r = PAN_R + d;
      const x = PAN_X + Math.cos(angle) * r;
      const y = PAN_Y + Math.sin(angle) * r;
      rect(ctx, d > length * 0.45 ? outer : inner, x - size / 2, y - size / 2, size, size);
    }
  }
}

function drawPan(ctx: Ctx, x: number) {
  // Mango hacia la derecha
  rect(ctx, "#0b0b14", x + 42, PAN_Y - 6, 58, 13);
  rect(ctx, "#7c7c8c", x + 42, PAN_Y - 4, 12, 9);
  rect(ctx, "#a86020", x + 54, PAN_Y - 5, 45, 11);
  rect(ctx, "#e0b878", x + 54, PAN_Y - 5, 45, 3);
  disc(ctx, "#0b0b14", x + 93, PAN_Y, 2);
  disc(ctx, "#0b0b14", x, PAN_Y, PAN_R);
  disc(ctx, "#8c8c9c", x, PAN_Y, PAN_R - 1);
  disc(ctx, "#4c4c58", x, PAN_Y, PAN_R - 3);
  disc(ctx, "#18181f", x, PAN_Y, PAN_R - 6);
  disc(ctx, "#2c2c36", x, PAN_Y, PAN_R - 9);
  // Brillo del aceite
  for (const [dx, dy, w] of [[-26, -20, 7], [-30, -15, 4], [22, 24, 6]]) rect(ctx, "#5c5c6c", x + dx, PAN_Y + dy, w, 2);
}

type Pose = {
  x: number;
  y: number;
  /** De 1 (cara de arriba) a -1 (dada la vuelta). */
  turn?: number;
  /** Más cerca de la cámara, más grande. */
  scale?: number;
  /** Altura sobre la estufa, para separar la sombra. */
  height?: number;
};

function drawFood(ctx: Ctx, food: Food, top: number, bottom: number, { x: cx, y: cy, turn = 1, scale = 1, height = 0 }: Pose) {
  const visible = turn >= 0 ? top : bottom;
  const under = turn >= 0 ? bottom : top;
  const layer = (grow: number, dx: number, dy: number, paint: (kind: "base" | "detail" | "fixed") => string) => {
    const rx = Math.max(1, Math.round(food.size[0] * scale)) + grow;
    const ry = Math.max(1, Math.round(food.size[1] * scale * Math.abs(turn))) + grow;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        const kind = food.pixel(x / (rx + 0.5), y / (ry + 0.5));
        if (kind) rect(ctx, paint(kind), cx + dx + x, cy + dy + y, 1, 1);
      }
    }
  };
  layer(1, 2 + height * 10, 3 + height * 16, () => "#0b0b14");
  // El borde deja ver cómo va el lado que toca la sartén.
  layer(2, 0, 0, () => shade(food.base, under));
  layer(0, 0, 0, (kind) => (kind === "fixed" ? food.fixed : shade(food[kind], visible)));
}

function drawSmoke(ctx: Ctx, cooked: number, time: number) {
  if (cooked < 0.35) return;
  const color = cooked > 0.85 ? "#3c3c48" : "#d8e0f0";
  for (let i = 0; i < 6; i++) {
    const rise = (time * 0.8 + i / 6) % 1;
    const size = 2 + Math.round(rise * 4);
    const angle = i * 2.4;
    const r = 16 + rise * 30;
    rect(ctx, color, PAN_X + Math.cos(angle) * r, PAN_Y + Math.sin(angle) * r - rise * 10, size, size);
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

/** Salto con vuelta: la comida se acerca a la cámara y vuelve a caer. */
function flipPose(t: number): Pose {
  const height = Math.sin(t * Math.PI);
  return { x: PAN_X, y: PAN_Y - Math.round(height * 8), turn: Math.cos(t * Math.PI), scale: 1 + height * 0.45, height };
}

export function drawGame(ctx: Ctx, world: World, time: number) {
  const { phase, phaseTime, side, cooked, food } = world;
  drawStove(ctx, world.flame);
  drawFlames(ctx, world.flame, time);
  // La sartén da un tirón al lanzar.
  const tossed = phase === "flipping" || phase === "leaving";
  drawPan(ctx, PAN_X + (tossed ? Math.round(Math.max(0, 1 - phaseTime / 0.2) * 4) : 0));

  const top = cooked[side === 0 ? 1 : 0];
  const bottom = cooked[side];
  if (phase === "leaving") {
    const t = Math.min(1, phaseTime / LEAVE_SECONDS);
    const height = Math.sin(t * Math.PI);
    const failed = world.verdict === "raw" || world.verdict === "burnt";
    // Lo servido cae en el plato; lo que se echó a perder sale por la izquierda.
    const [toX, toY, size] = failed ? [-60, PAN_Y, 1] : [PLATE_X, PLATE_Y, 0.45];
    drawFood(ctx, food, top, bottom, {
      x: Math.round(PAN_X + (toX - PAN_X) * t),
      y: Math.round(PAN_Y + (toY - PAN_Y) * t),
      scale: 1 + (size - 1) * t + height * 0.25,
      height,
    });
  } else if (phase === "flipping") {
    drawFood(ctx, food, top, bottom, flipPose(Math.min(1, phaseTime / FLIP_SECONDS)));
  } else {
    const height = phase === "entering" ? 1 - Math.min(1, phaseTime / ENTER_SECONDS) : 0;
    const shake = phase === "cooking" && Math.floor(time * 10) % 4 === 0 ? 1 : 0;
    drawFood(ctx, food, top, bottom, { x: PAN_X + shake, y: PAN_Y, scale: 1 + height * 0.8, height });
  }
  if (phase === "cooking") drawSmoke(ctx, bottom, time);
  drawMeter(ctx, world);
}

/** Portada: la sartén voltea comida sola. */
export function drawTitle(ctx: Ctx, menu: readonly Food[], time: number) {
  drawStove(ctx, 2);
  drawFlames(ctx, 2, time);
  drawPan(ctx, PAN_X);
  const cycle = time / 1.6;
  drawFood(ctx, menu[Math.floor(cycle) % menu.length], 0, 0.7, flipPose(Math.min(1, (cycle % 1) * 2)));
}
