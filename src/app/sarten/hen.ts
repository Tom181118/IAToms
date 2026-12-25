/** Doña Clueca: vigila la cocina desde el piso y se le nota todo en la cara. */
export type Mood = "calm" | "happy" | "worried" | "angry";

type Ctx = CanvasRenderingContext2D;

const INK = "#3a2030";
const FEATHER = "#c8683c";
const LIGHT = "#e89860";
const SCARF = { base: "#d8402c", dark: "#a02818" };
export type Scarf = typeof SCARF;

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function oval(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry: number, from = -ry, to = ry) {
  for (let y = from; y <= to; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)));
    rect(ctx, color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

function drawEyes(ctx: Ctx, x: number, y: number, mood: Mood, look: number, blink: boolean) {
  for (const side of [-1, 1]) {
    const cx = x + side * 5;
    if (mood === "happy") {
      rect(ctx, INK, cx - 2, y + 1, 1, 1);
      rect(ctx, INK, cx - 1, y, 3, 1);
      rect(ctx, INK, cx + 2, y + 1, 1, 1);
      continue;
    }
    if (blink) {
      rect(ctx, INK, cx - 2, y + 1, 5, 1);
      continue;
    }
    const tall = mood === "worried" ? 3 : 2;
    oval(ctx, INK, cx, y, 3, tall + 1);
    oval(ctx, "#fff8e4", cx, y, 2, tall);
    rect(ctx, INK, cx + look, y + (mood === "worried" ? 0 : 1), 1, 2);
    if (mood === "angry") {
      // Cejas hacia el pico
      rect(ctx, INK, cx - 3, y - (side < 0 ? 4 : 2), 3, 2);
      rect(ctx, INK, cx, y - (side < 0 ? 2 : 4), 3, 2);
    }
  }
}

/** `x`, `y` es el centro de la cabeza. `look` va de -1 a 1: hacia qué lado mira. */
export function drawHen(ctx: Ctx, x: number, y: number, mood: Mood, look: number, time: number, scarf: Scarf = SCARF) {
  const beat = mood === "happy" ? Math.floor(time * 8) % 2 : Math.floor(time * 1.5) % 2;
  const top = y - (mood === "happy" ? beat * 2 : 0) + (mood === "angry" ? Math.floor(time * 16) % 2 : 0);
  // Cuerpo y alas
  oval(ctx, INK, x, y + 21, 17, 13);
  oval(ctx, FEATHER, x, y + 21, 16, 12);
  oval(ctx, LIGHT, x, y + 21, 8, 10);
  const flap = mood === "happy" || mood === "angry" ? beat * 3 : 0;
  for (const side of [-1, 1]) {
    oval(ctx, INK, x + side * 15, y + 19 - flap, 4, 8);
    oval(ctx, "#a04c28", x + side * 15, y + 19 - flap, 3, 7);
  }
  // Cresta
  for (const dx of [-4, 0, 4]) {
    oval(ctx, INK, x + dx, top - 12, 3, 4);
    oval(ctx, "#f06850", x + dx, top - 12, 2, 3);
  }
  // Cabeza y pañuelo de lunares
  oval(ctx, INK, x, top, 13, 12);
  oval(ctx, FEATHER, x, top, 12, 11);
  oval(ctx, scarf.base, x, top, 12, 11, -11, -4);
  rect(ctx, scarf.dark, x - 11, top - 4, 23, 1);
  for (const [dx, dy] of [[-7, -7], [-2, -9], [3, -7], [7, -6], [-3, -6]]) rect(ctx, "#fff8e4", x + dx, top + dy, 2, 1);
  drawEyes(ctx, x, top, mood, Math.round(look), Math.floor(time * 4) % 14 === 0);
  // Pico
  const open = mood === "angry" || mood === "worried" ? 2 : 0;
  rect(ctx, INK, x - 3, top + 3, 7, 5 + open);
  rect(ctx, "#f8b800", x - 2, top + 4, 5, 2);
  rect(ctx, "#e08800", x - 1, top + 6 + open, 3, 1);
  // Mejillas y nudo del pañuelo
  for (const side of [-1, 1]) {
    rect(ctx, "#f08868", x + side * 9 - 1, top + 4, 3, 2);
    oval(ctx, INK, x + side * 5, top + 13, 4, 3);
    oval(ctx, scarf.base, x + side * 5, top + 13, 3, 2);
  }
  rect(ctx, scarf.dark, x - 1, top + 11, 3, 4);
  if (mood === "worried") {
    rect(ctx, "#48a8d8", x + 14, top - 6 + beat * 2, 2, 4);
    rect(ctx, "#fff8e4", x + 14, top - 5 + beat * 2, 1, 1);
  }
}

/** Una pluma por cada vida. */
export function drawFeather(ctx: Ctx, x: number, y: number, kept: boolean) {
  oval(ctx, INK, x, y, 3, 6);
  oval(ctx, kept ? FEATHER : "#d8ecf4", x, y, 2, 5);
  if (kept) rect(ctx, LIGHT, x - 1, y - 3, 1, 5);
  rect(ctx, INK, x, y - 2, 1, 10);
}
