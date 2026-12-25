import type { Mood } from "./hen";

/** El chef del modo infinito: exigente, de chaquetilla blanca y con poca paciencia. */
type Ctx = CanvasRenderingContext2D;

const INK = "#2b211b";
const SKIN = { base: "#f0bc94", light: "#fcd4b0", shade: "#d09470" };
/** Cuando se enfada se pone colorado. */
const FLUSHED: typeof SKIN = { base: "#ec9474", light: "#f8b08c", shade: "#c46850" };
const HAIR = { base: "#dcb05c", light: "#f8dc94", shade: "#a47834" };
const JACKET = { base: "#f8f4ec", shade: "#cfc6ba", fold: "#a89e92" };

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Filas centradas en `x`: medio ancho de cada una, de arriba abajo, con contorno. */
function shape(ctx: Ctx, color: string, x: number, top: number, halves: readonly number[]) {
  halves.forEach((half, i) => rect(ctx, INK, x - half - 1, top + i - 1, half * 2 + 3, 3));
  halves.forEach((half, i) => rect(ctx, color, x - half, top + i, half * 2 + 1, 1));
}

function drawJacket(ctx: Ctx, x: number, y: number) {
  shape(ctx, JACKET.base, x, y, [6, 10, 13, 15, 16, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18]);
  rect(ctx, JACKET.shade, x + 12, y + 5, 6, 17);
  rect(ctx, JACKET.shade, x - 18, y + 8, 2, 14);
  // Solapa cruzada, doble botonadura y cuello mao
  rect(ctx, JACKET.fold, x + 5, y + 2, 1, 9);
  for (const dy of [4, 8]) for (const dx of [-5, 2]) rect(ctx, INK, x + dx, y + dy, 2, 2);
  rect(ctx, INK, x - 7, y - 2, 15, 4);
  rect(ctx, JACKET.base, x - 6, y - 1, 6, 3);
  rect(ctx, JACKET.base, x + 1, y - 1, 6, 3);
}

/** Brazos cruzados, o las manos en alto cuando grita. */
function drawArms(ctx: Ctx, x: number, y: number, mood: Mood, skin: typeof SKIN, beat: number) {
  if (mood === "angry") {
    for (const side of [-1, 1]) {
      const hand = x + side * 19 - 2;
      const top = y - 5 - beat * 2;
      rect(ctx, INK, hand - 2, top + 4, 9, 14);
      rect(ctx, JACKET.base, hand - 1, top + 7, 7, 10);
      rect(ctx, JACKET.shade, hand - 1, top + 7, 7, 2);
      rect(ctx, INK, hand - 2, top - 2, 8, 8);
      rect(ctx, skin.base, hand - 1, top - 1, 6, 7);
      for (const dx of [1, 3]) rect(ctx, skin.shade, hand + dx, top - 1, 1, 3);
    }
    return;
  }
  rect(ctx, INK, x - 17, y + 11, 35, 10);
  rect(ctx, JACKET.base, x - 16, y + 12, 33, 8);
  rect(ctx, JACKET.shade, x - 16, y + 18, 33, 2);
  for (let i = 0; i < 16; i++) rect(ctx, JACKET.fold, x - 8 + i, y + 12 + Math.floor(i / 2.2), 1, 1);
  rect(ctx, INK, x - 13, y + 12, 7, 6);
  rect(ctx, skin.base, x - 12, y + 13, 5, 4);
  rect(ctx, skin.shade, x - 12, y + 15, 5, 1);
  rect(ctx, INK, x + 8, y + 13, 7, 6);
  rect(ctx, skin.base, x + 9, y + 14, 5, 4);
  rect(ctx, skin.shade, x + 9, y + 16, 5, 1);
}

function drawHair(ctx: Ctx, x: number, top: number) {
  // Mechones revueltos: dónde nace cada uno, cuánto sube y cuánto cae sobre la frente
  const locks = [[-9, 3, 4], [-7, 7, 2], [-5, 5, 1], [-3, 10, 2], [-1, 8, 0], [1, 12, 1], [3, 9, 0], [5, 12, 1], [7, 7, 2], [9, 8, 4]] as const;
  for (const [dx, h] of locks) rect(ctx, INK, x + dx - 2, top - h, 5, h);
  for (const [i, [dx, h, fringe]] of locks.entries()) {
    rect(ctx, i % 3 === 2 ? HAIR.shade : HAIR.base, x + dx - 1, top - h + 1, 3, h - 1 + fringe);
    rect(ctx, HAIR.light, x + dx - 1, top - h + 1, 1, Math.floor(h / 2));
  }
  for (const side of [-1, 1]) rect(ctx, HAIR.shade, x + side * 10 - (side < 0 ? 0 : 1), top + 1, 2, 7);
}

function drawFace(ctx: Ctx, x: number, y: number, mood: Mood, look: number, blink: boolean, skin: typeof SKIN) {
  // Arrugas de la frente y surcos a los lados de la boca
  if (mood !== "happy") rect(ctx, skin.shade, x - 3, y - 6, 7, 1);
  for (const side of [-1, 1]) {
    const cx = x + side * 5;
    const lift = mood === "worried" && side > 0 ? 2 : 0;
    const inner = cx - side * 2;
    // Cejas: hacia abajo en el centro cuando frunce el ceño
    for (let i = 0; i < 6; i++) {
      const drop = mood === "happy" ? 0 : mood === "angry" ? Math.floor((5 - i) / 1.6) : Math.floor((5 - i) / 3);
      rect(ctx, HAIR.shade, inner + side * i, y - 4 + drop - lift, 1, 2);
    }
    if (blink || mood === "happy") {
      rect(ctx, INK, cx - 2, y, 5, 1);
      if (mood === "happy") rect(ctx, INK, cx - 1, y - 1, 3, 1);
    } else {
      rect(ctx, INK, cx - 2, y - 1, 5, 1);
      rect(ctx, "#fcfcfc", cx - 2, y, 5, 2);
      rect(ctx, "#3c6c94", cx - 1 + look, y, 2, 2);
      rect(ctx, INK, cx + look, y, 1, 1);
    }
    rect(ctx, skin.shade, cx - 2, y + 3, 4, 1);
    rect(ctx, skin.shade, x + side * 6, y + 6, 1, 4);
  }
  rect(ctx, skin.light, x - 1, y, 2, 5);
  rect(ctx, skin.shade, x + 1, y + 1, 1, 4);
  rect(ctx, skin.shade, x - 2, y + 5, 5, 1);
  if (mood === "angry") {
    rect(ctx, INK, x - 5, y + 7, 11, 6);
    rect(ctx, "#fcfcfc", x - 4, y + 8, 9, 1);
    rect(ctx, "#a83c30", x - 3, y + 10, 7, 2);
  } else if (mood === "happy") {
    rect(ctx, INK, x - 4, y + 8, 9, 1);
    rect(ctx, "#fcfcfc", x - 3, y + 9, 7, 1);
    rect(ctx, INK, x - 3, y + 10, 7, 1);
    for (const side of [-1, 1]) rect(ctx, INK, x + side * 5, y + 7, 1, 1);
  } else {
    // Boca apretada
    rect(ctx, INK, x - 3, y + 9, 7, 1);
    rect(ctx, INK, x + (mood === "worried" ? 4 : -4), y + 10, 1, 1);
  }
  // Hoyuelo de la barbilla
  rect(ctx, skin.shade, x, y + 13, 1, 1);
}

/** `x`, `y` es el centro de la cabeza, y `look` va de -1 a 1: el mismo hueco y los mismos ánimos que Doña Clueca. */
export function drawChef(ctx: Ctx, x: number, y: number, mood: Mood, look: number, time: number) {
  const beat = Math.floor(time * (mood === "angry" ? 12 : mood === "happy" ? 5 : 1.2)) % 2;
  const skin = mood === "angry" ? FLUSHED : SKIN;
  drawJacket(ctx, x, y + 15);
  const head = y - 1 + (mood === "calm" ? 0 : beat);
  rect(ctx, INK, x - 5, y + 10, 11, 5);
  rect(ctx, skin.shade, x - 4, y + 10, 9, 4);
  for (const side of [-1, 1]) {
    rect(ctx, INK, x + side * 11 - 2, head - 1, 5, 7);
    rect(ctx, skin.shade, x + side * 11 - 1, head, 3, 5);
  }
  shape(ctx, skin.base, x, head - 10, [8, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 8, 8, 7, 6, 5, 3]);
  rect(ctx, skin.shade, x + 9, head - 2, 2, 8);
  drawHair(ctx, x, head - 9);
  drawFace(ctx, x, head, mood, Math.round(look), Math.floor(time * 4) % 17 === 0, skin);
  drawArms(ctx, x, y + 15, mood, skin, beat);
  if (mood === "worried") {
    rect(ctx, "#48a8d8", x + 13, head - 6 + beat * 2, 2, 4);
    rect(ctx, "#fcfcfc", x + 13, head - 5 + beat * 2, 1, 1);
  }
}

const STAR = [0, 0, 1, 1, 4, 3, 2, 2, 3, 3];
/** Una estrella por cada vida. */
export function drawStar(ctx: Ctx, x: number, y: number, kept: boolean) {
  STAR.forEach((half, i) => rect(ctx, INK, x - half - 1, y - 5 + i, half * 2 + 3, 2));
  rect(ctx, INK, x, y - 6, 1, 1);
  STAR.forEach((half, i) => {
    rect(ctx, kept ? "#e8b850" : "#8c7f71", x - half, y - 5 + i, half * 2 + 1, 1);
    if (i > 7) rect(ctx, INK, x, y - 5 + i, 1, 1);
  });
  if (kept) rect(ctx, "#fcecb4", x - 1, y - 2, 2, 1);
}
