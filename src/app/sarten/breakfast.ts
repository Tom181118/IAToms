import { type Ctx, disc, drawEgg, drawPaper, drawPin, INK, type Margin, PAPER, rect, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { recipes } from "./eggs";
import { drawHen } from "./hen";

/** El desayunador de la portada, visto de frente. */
const BAR_Y = 128;
const FLOOR_Y = 222;
/** Cada cuánto se repiten ventanas y taburetes en pantallas anchas. */
const WINDOW_GAP = 144;
const STOOL_GAP = 45;

/** Posiciones repetidas que se alcanzan a ver, contando el piso que sobra a los lados. */
function repeat(start: number, gap: number, width: number, margin: Margin) {
  const spots: number[] = [];
  for (let x = start - Math.ceil((start + width + margin.x) / gap) * gap; x < SCREEN_WIDTH + margin.x; x += gap) spots.push(x);
  return spots;
}

function drawWall(ctx: Ctx, margin: Margin) {
  const left = -margin.x;
  const width = SCREEN_WIDTH + margin.x * 2;
  rect(ctx, "#fce4a8", left, -margin.y, width, BAR_Y + margin.y);
  for (const x of repeat(4, 12, 4, margin)) rect(ctx, "#f8d890", x, -margin.y, 4, BAR_Y + margin.y);
  // Banderines junto al techo, si hay sitio
  if (margin.y < 16) return;
  const top = -margin.y + 6;
  rect(ctx, INK, left, top, width, 1);
  const colors = ["#d8402c", "#fcfcfc", "#8cd4f0", "#f8b800"];
  repeat(6, 16, 12, margin).forEach((x, i) => {
    for (let row = 0; row < 9; row++) {
      const inset = Math.floor(row * 0.65);
      rect(ctx, row === 8 ? INK : colors[i % colors.length], x + inset, top + 1 + row, 12 - inset * 2, 1);
    }
  });
}

const DAY = { sky: "#8cd4f0", middle: "#b4e4f8", low: "#fce8c0", glow: "#fcf0a8", sun: "#f8c84c", cloud: "#fcfcfc", far: "#88c070", near: "#58a050" };
const NIGHT: typeof DAY = { sky: "#283070", middle: "#384890", low: "#6860b0", glow: "#7880c8", sun: "#fcfcfc", cloud: "#5868a8", far: "#386068", near: "#284850" };

function drawWindow(ctx: Ctx, x: number, time: number, night: boolean) {
  const light = night ? NIGHT : DAY;
  const y = 50;
  const w = 88;
  const h = 62;
  rect(ctx, INK, x - 4, y - 4, w + 8, h + 8);
  rect(ctx, PAPER, x - 3, y - 3, w + 6, h + 6);
  rect(ctx, light.sky, x, y, w, h);
  rect(ctx, light.middle, x, y + 18, w, h - 18);
  rect(ctx, light.low, x, y + 34, w, h - 34);
  const glow = Math.floor(time * 2) % 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (night) {
    for (const [dx, dy] of [[22, 24], [30, 7], [38, 18], [50, 9], [72, 6], [66, 14], [27, 36]]) {
      rect(ctx, "#fcfcfc", x + dx, y + dy, (dx + glow) % 3 ? 1 : 2, 1);
    }
  }
  disc(ctx, light.glow, x + 62, y + 30, 14 + glow);
  disc(ctx, light.sun, x + 62, y + 30, 10);
  // De noche, la luna menguante
  if (night) disc(ctx, light.glow, x + 58, y + 27, 8);
  for (const [start, cy, speed] of [[10, y + 10, 2.2], [58, y + 5, 1.4]]) {
    const cx = x - 26 + ((start + time * speed) % (w + 30));
    rect(ctx, light.cloud, cx, cy + 3, 22, 4);
    rect(ctx, light.cloud, cx + 4, cy, 12, 3);
  }
  // Colinas
  for (let i = 0; i < w; i++) {
    const far = Math.round(8 + Math.sin(i * 0.07 + 1) * 5);
    const near = Math.round(5 + Math.sin(i * 0.1 + 4) * 4);
    rect(ctx, light.far, x + i, y + h - far - 6, 1, far + 6);
    rect(ctx, light.near, x + i, y + h - near - 2, 1, near + 2);
  }
  ctx.restore();
  rect(ctx, PAPER, x + w / 2 - 1, y, 3, h);
  rect(ctx, PAPER, x, y + h / 2, w, 3);
  // Cortinas de cuadros
  for (let row = 0; row < h - 8; row++) {
    const open = Math.round(18 - (row / h) * 10);
    for (const side of [0, 1]) {
      for (let i = 0; i < open; i++) {
        const checks = (Math.floor(i / 3) % 2) + (Math.floor(row / 3) % 2);
        rect(ctx, ["#d8402c", "#f08c78", PAPER][checks], side ? x + w - 1 - i : x + i, y + row, 1, 1);
      }
      rect(ctx, INK, side ? x + w - 1 - open : x + open, y + row, 1, 1);
    }
  }
  rect(ctx, INK, x - 7, y - 6, w + 14, 3);
  rect(ctx, "#b87840", x - 7, y - 5, w + 14, 1);
}

function drawBar(ctx: Ctx, margin: Margin) {
  const left = -margin.x;
  const width = SCREEN_WIDTH + margin.x * 2;
  // Frente de tablas celestes
  rect(ctx, "#8cd4f0", left, BAR_Y + 9, width, FLOOR_Y - BAR_Y - 9);
  for (const x of repeat(0, 14, 1, margin)) {
    rect(ctx, "#68b4d4", x, BAR_Y + 9, 1, FLOOR_Y - BAR_Y - 9);
    rect(ctx, "#b4e4f8", x + 1, BAR_Y + 9, 1, FLOOR_Y - BAR_Y - 9);
  }
  rect(ctx, "#4c94b4", left, BAR_Y + 9, width, 3);
  rect(ctx, PAPER, left, FLOOR_Y - 7, width, 7);
  rect(ctx, INK, left, FLOOR_Y - 8, width, 1);
  // Cubierta de madera
  rect(ctx, INK, left, BAR_Y - 1, width, 11);
  rect(ctx, "#e0a868", left, BAR_Y, width, 4);
  rect(ctx, "#c88848", left, BAR_Y + 4, width, 5);
  for (const x of repeat(10, 34, 14, margin)) rect(ctx, "#a86830", x, BAR_Y + 6, 14, 1);
}

function drawFloor(ctx: Ctx, margin: Margin) {
  const left = -margin.x;
  rect(ctx, "#fcfcfc", left, FLOOR_Y, SCREEN_WIDTH + margin.x * 2, SCREEN_HEIGHT + margin.y - FLOOR_Y);
  // Azulejos más altos cuanto más cerca
  let y = FLOOR_Y;
  for (let row = 0; y < SCREEN_HEIGHT + margin.y; row++) {
    const height = 7 + row * 2;
    for (const x of repeat(row % 2 ? 0 : 15, 30, 15, margin)) rect(ctx, "#8cd4f0", x, y, 15, height);
    y += height;
  }
  rect(ctx, INK, left, FLOOR_Y, SCREEN_WIDTH + margin.x * 2, 1);
}

function drawStool(ctx: Ctx, x: number) {
  const seat = 176;
  for (const dx of [-9, 7]) {
    rect(ctx, INK, x + dx - 1, seat + 6, 4, 62);
    rect(ctx, "#b87840", x + dx, seat + 6, 2, 61);
  }
  rect(ctx, INK, x - 9, seat + 34, 18, 4);
  rect(ctx, "#b87840", x - 9, seat + 35, 18, 2);
  rect(ctx, INK, x - 14, seat, 28, 8);
  rect(ctx, "#d8402c", x - 13, seat + 1, 26, 6);
  rect(ctx, "#f08c78", x - 13, seat + 1, 26, 2);
}

function drawMug(ctx: Ctx, x: number, time: number) {
  const y = BAR_Y - 15;
  rect(ctx, INK, x + 12, y + 3, 6, 9);
  rect(ctx, "#fcfcfc", x + 13, y + 4, 4, 7);
  rect(ctx, INK, x + 13, y + 6, 2, 3);
  rect(ctx, INK, x - 1, y - 1, 15, 16);
  rect(ctx, "#fcfcfc", x, y, 13, 14);
  rect(ctx, "#2858a0", x, y, 13, 2);
  rect(ctx, "#583018", x + 1, y + 1, 11, 1);
  for (const [dx, dy] of [[3, 6], [8, 9], [5, 11], [10, 5]]) rect(ctx, "#6890c8", x + dx, y + dy, 1, 1);
  for (let i = 0; i < 3; i++) {
    const rise = (time * 0.5 + i / 3) % 1;
    rect(ctx, "#fcfcfc", x + 3 + i * 3 + Math.sin(rise * 7 + i) * 2, y - 4 - rise * 16, 2, rise < 0.7 ? 3 : 1);
  }
}

function drawJuice(ctx: Ctx, x: number) {
  const y = BAR_Y - 18;
  rect(ctx, INK, x - 1, y - 1, 12, 19);
  rect(ctx, "#d4eef8", x, y, 10, 17);
  rect(ctx, "#f89820", x, y + 4, 10, 13);
  rect(ctx, "#fcc050", x + 1, y + 4, 2, 12);
  rect(ctx, "#d8402c", x + 6, y - 7, 2, 11);
}

function drawToast(ctx: Ctx, x: number) {
  for (const [dx, dy] of [[5, 0], [0, 2]]) {
    const y = BAR_Y - 17 + dy;
    rect(ctx, INK, x + dx - 1, y, 16, 15);
    rect(ctx, INK, x + dx, y - 1, 14, 16);
    rect(ctx, "#b87030", x + dx, y, 14, 14);
    rect(ctx, "#f0c078", x + dx + 2, y + 2, 10, 11);
  }
  // Mantequilla derritiéndose
  rect(ctx, "#fcf090", x + 4, BAR_Y - 10, 5, 4);
  rect(ctx, "#fcf090", x + 5, BAR_Y - 6, 1, 2);
}

function drawPlate(ctx: Ctx, x: number) {
  const y = BAR_Y - 3;
  rect(ctx, INK, x - 21, y - 2, 42, 4);
  rect(ctx, INK, x - 13, y + 1, 26, 3);
  rect(ctx, "#fcfcfc", x - 20, y - 1, 40, 2);
  rect(ctx, "#2858a0", x - 20, y - 1, 3, 2);
  rect(ctx, "#2858a0", x + 17, y - 1, 3, 2);
  rect(ctx, "#fcfcfc", x - 12, y + 1, 24, 2);
  // Huevo frito visto casi de lado
  drawEgg(ctx, recipes[0], 0, 2, { x, y: y - 4, scale: 0.5, turn: 0.24 });
  disc(ctx, INK, x - 1, y - 7, 5);
  rect(ctx, "#fcfcfc", x - 7, y - 5, 13, 4);
  for (let row = 0; row < 5; row++) {
    const half = [2, 3, 4, 4, 4][row];
    rect(ctx, "#f8b800", x - 1 - half, y - 11 + row + 1, half * 2 + 1, 1);
  }
  rect(ctx, "#fff8e4", x - 3, y - 9, 2, 1);
}

/** El desayunador, de día o de noche. `shift` son los píxeles que está corrido al pasar de un modo a otro. */
export function drawBreakfast(ctx: Ctx, margin: Margin, time: number, night: boolean, shift: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, margin.x + shift, margin.y);
  const screen = [-margin.x, -margin.y, SCREEN_WIDTH + margin.x * 2, SCREEN_HEIGHT + margin.y * 2] as const;
  ctx.beginPath();
  ctx.rect(...screen);
  ctx.clip();
  drawWall(ctx, margin);
  for (const x of repeat(76, WINDOW_GAP, 88, margin)) drawWindow(ctx, x, time, night);
  const cheerful = Math.floor(time / 2.4) % 3 === 1;
  drawHen(ctx, 38, 96, cheerful ? "happy" : "calm", 1, time);
  drawBar(ctx, margin);
  drawPlate(ctx, 88);
  drawToast(ctx, 113);
  drawMug(ctx, 137, time);
  drawJuice(ctx, 161);
  drawFloor(ctx, margin);
  for (const x of repeat(22, STOOL_GAP, 14, margin)) drawStool(ctx, x);
  if (night) {
    ctx.globalCompositeOperation = "multiply";
    rect(ctx, "#b0a4dc", ...screen);
    ctx.globalCompositeOperation = "source-over";
  }
  drawPaper(ctx, 52, 0, 86, 41);
  drawPin(ctx, 95);
  ctx.restore();
}
