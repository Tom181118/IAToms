import type { Cookware } from "./cookware";
import { type Recipe, recipes, TONES, toneOf } from "./eggs";
import { ACTION_SECONDS, ENTER_SECONDS, type Flame, isFailure, judge, LEAVE_SECONDS, LIVES, mostCooked, type Pan, type World } from "./engine";
import { drawFeather, drawHen, type Mood } from "./hen";
import type { Level } from "./levels";

/** La cocina vista desde arriba. */
export const SCREEN_WIDTH = 180;
export const SCREEN_HEIGHT = 280;

/** Contorno cálido en vez de negro. */
const INK = "#3a2030";
const PAPER = "#fff8e4";
const TILE = 15;
/** Piso que se ve a cada lado de la estufa. */
const SIDE = 10;

const STOVE_Y = 52;
const PANEL_Y = 229;
const COUNTER_Y = 247;
const PLATE = { x: 156, y: 262, r: 14 };
/** Las comidas están dibujadas para una sartén de este radio. */
const FULL_RADIUS = 46;

export type Spot = {
  x: number;
  y: number;
  r: number;
  handle: "right" | "left" | "down";
  /** Sitio de la guía de colores. */
  guide: { x: number; y: number; width: number; height: number };
};

const spot = (x: number, y: number, r: number, handle: Spot["handle"], width: number, guideY: number, height = 12): Spot => ({
  x, y, r, handle, guide: { x: x - width / 2, y: guideY, width, height },
});

const LAYOUTS: readonly (readonly Spot[])[] = [
  [{ ...spot(74, 156, 46, "right", 150, 60, 27), guide: { x: 15, y: 60, width: 150, height: 27 } }],
  [spot(49, 132, 33, "down", 75, 66, 16), spot(131, 132, 33, "down", 75, 66, 16)],
  [spot(48, 102, 27, "left", 70, 53), spot(132, 102, 27, "right", 70, 53), spot(90, 190, 27, "right", 70, 141)],
  [spot(48, 102, 27, "left", 70, 53), spot(132, 102, 27, "right", 70, 53), spot(48, 190, 27, "left", 70, 141), spot(132, 190, 27, "right", 70, 141)],
];

export const layoutFor = (pans: number) => LAYOUTS[pans - 1];

/** Sartén más cercana a un punto de la pantalla. */
export function panAt(pans: number, x: number, y: number) {
  const distances = layoutFor(pans).map((s) => Math.hypot(s.x - x, s.y - y));
  return distances.indexOf(Math.min(...distances));
}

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

/** Piso de azulejo celeste y blanco, con una flor en los blancos y un rombo en los celestes. */
function drawFloor(ctx: Ctx) {
  rect(ctx, "#fcfcfc", 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  for (let row = 0; row * TILE < SCREEN_HEIGHT; row++) {
    const y = row * TILE;
    for (let col = 0; col * TILE < SCREEN_WIDTH; col++) {
      const x = col * TILE;
      // Debajo de la estufa no se ve.
      if (y > STOVE_Y && y + TILE < COUNTER_Y && x > SIDE && x + TILE < SCREEN_WIDTH - SIDE) continue;
      if ((row + col) % 2) {
        rect(ctx, "#8cd4f0", x, y, TILE, TILE);
        for (let d = 0; d < 4; d++) rect(ctx, "#b4e4f8", x + 7 - d, y + 4 + d, d * 2 + 1, 7 - d * 2);
      } else {
        for (const [dx, dy] of [[6, 3], [6, 9], [3, 6], [9, 6]]) rect(ctx, "#b4e4f8", x + dx, y + dy, 3, 3);
        rect(ctx, "#8cd4f0", x + 6, y + 6, 3, 3);
      }
      rect(ctx, "#d4eef8", x, y, TILE, 1);
      rect(ctx, "#d4eef8", x, y, 1, TILE);
    }
  }
}

/** Papel de comanda, con el borde de abajo rasgado. */
function drawPaper(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, "#6898ac", x + 2, y + 2, w, h);
  rect(ctx, INK, x - 1, y - 1, w + 2, h + 1);
  rect(ctx, PAPER, x, y, w, h);
  for (let i = 0; i < w; i += 6) {
    rect(ctx, INK, x + i, y + h, 3, 3);
    rect(ctx, PAPER, x + i, y + h, 2, 2);
    rect(ctx, INK, x + i + 3, y + h, 3, 1);
  }
}

function drawBurner(ctx: Ctx, x: number, y: number, r: number) {
  disc(ctx, "#d8c4a0", x, y, r + 2);
  disc(ctx, "#34343c", x, y, r);
  disc(ctx, "#5c5c6c", x, y, Math.round(r * 0.45));
  disc(ctx, "#18181f", x, y, Math.round(r * 0.25));
  rect(ctx, INK, x - r - 4, y - 1, r * 2 + 9, 3);
  rect(ctx, INK, x - 1, y - r - 4, 3, r * 2 + 9);
}

const flameColor = (flame: Flame) => (flame === 3 ? "#d8402c" : "#2890d0");

function drawStove(ctx: Ctx, spots: readonly Spot[], flames: readonly Flame[]) {
  // Estufa esmaltada color crema, con esquinas redondeadas
  const body = (color: string, inset: number, top: number, bottom: number) => {
    for (const [cut, trim] of [[3, 0], [1, 1], [0, 3]]) {
      rect(ctx, color, SIDE - 1 + inset + cut, top + trim, SCREEN_WIDTH - (SIDE - 1 + inset + cut) * 2, bottom - top - trim * 2);
    }
  };
  body("#6898ac", 0, STOVE_Y + 2, COUNTER_Y + 3);
  body(INK, 0, STOVE_Y - 2, COUNTER_Y);
  body("#fcf0d4", 1, STOVE_Y - 1, COUNTER_Y - 1);
  if (spots.length === 1) for (const y of [112, 204]) drawBurner(ctx, 152, y, 13);
  if (spots.length === 3) for (const x of [26, 154]) drawBurner(ctx, x, 204, 12);
  for (const s of spots) drawBurner(ctx, s.x, s.y, s.r + 3);

  // Una perilla por sartén, con su nivel de fuego
  rect(ctx, INK, SIDE, PANEL_Y - 1, SCREEN_WIDTH - SIDE * 2, 1);
  rect(ctx, "#f8c84c", SIDE, PANEL_Y, SCREEN_WIDTH - SIDE * 2, COUNTER_Y - PANEL_Y - 4);
  rect(ctx, "#fce08c", SIDE, PANEL_Y, SCREEN_WIDTH - SIDE * 2, 2);
  flames.forEach((flame, i) => {
    const x = Math.round(SIDE + ((SCREEN_WIDTH - SIDE * 2) / flames.length) * (i + 0.5)) - 7;
    const y = PANEL_Y + 7;
    disc(ctx, INK, x, y, 6);
    disc(ctx, PAPER, x, y, 5);
    const [dx, dy] = { 1: [-3, 0], 2: [0, -3], 3: [3, 0] }[flame];
    rect(ctx, INK, x + Math.min(0, dx) - 1, y + Math.min(0, dy) - 1, Math.abs(dx) + 3, Math.abs(dy) + 3);
    rect(ctx, flameColor(flame), x + dx - 1, y + dy - 1, 3, 3);
    for (const level of [1, 2, 3]) {
      rect(ctx, level <= flame ? flameColor(flame) : "#c89020", x + 6 + level * 4, y + 6 - level * 4, 3, level * 4);
    }
  });

  // Banquito de madera con un plato de peltre
  disc(ctx, "#6898ac", PLATE.x + 1, PLATE.y + 2, PLATE.r + 2);
  disc(ctx, INK, PLATE.x, PLATE.y, PLATE.r + 2);
  disc(ctx, "#c88848", PLATE.x, PLATE.y, PLATE.r + 1);
  disc(ctx, "#2858a0", PLATE.x, PLATE.y, PLATE.r - 1);
  disc(ctx, "#fcfcfc", PLATE.x, PLATE.y, PLATE.r - 2);
  for (const [dx, dy] of [[-9, -3], [-6, 7], [8, -6], [7, 6], [0, -10], [2, 10]]) rect(ctx, "#6890c8", PLATE.x + dx, PLATE.y + dy, 1, 1);
}

/** Las llamas asoman alrededor de la sartén. */
function drawFlames(ctx: Ctx, { x: cx, y: cy, r }: Spot, flame: Flame, time: number) {
  const reach = [0, 0.07, 0.15, 0.25][flame] * r;
  const [outer, inner] = flame === 3 ? ["#d82800", "#f8b800"] : ["#0078f8", "#58d8fc"];
  const count = Math.round(r * 0.6);
  const wide = r > 30 ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const length = reach + (Math.floor(time * 12 + i * 1.7) % 3);
    for (let d = 0; d <= length; d++) {
      const size = d > length * 0.6 ? 2 : wide;
      const x = cx + Math.cos(angle) * (r + d);
      const y = cy + Math.sin(angle) * (r + d);
      rect(ctx, d > length * 0.45 ? outer : inner, x - size / 2, y - size / 2, size, size);
    }
  }
}

export function drawCookware(ctx: Ctx, { id, colors }: Cookware, { x, y, r, handle }: Pick<Spot, "x" | "y" | "r" | "handle">) {
  // `along` se aleja del centro; `across` es el grosor del mango.
  const bar = (color: string, along: number, across: number, length: number, thick: number) => {
    if (handle === "right") rect(ctx, color, x + along, y + across, length, thick);
    else if (handle === "left") rect(ctx, color, x - along - length, y + across, length, thick);
    else rect(ctx, color, x + across, y + along, thick, length);
  };
  const thick = r > 30 ? 11 : 9;
  const half = (thick - 1) / 2;
  const length = Math.round(r * 1.2);
  bar(INK, r - 4, -half - 1, length + 2, thick + 2);
  bar("#7c7c8c", r - 4, -half + 1, 10, thick - 2);
  bar(colors.handle, r + 6, -half, length - 9, thick);
  if (id === "hierro") {
    // Mango forrado con tela de cuadros
    for (let i = 0; i < length - 9; i += 6) bar(colors.stripe, r + 6 + i, -half, Math.min(3, length - 9 - i), thick);
    for (let j = -half; j <= half; j += 6) {
      bar(colors.stripe, r + 6, j, length - 9, Math.min(3, half - j + 1));
      for (let i = 0; i < length - 9; i += 6) bar(PAPER, r + 6 + i, j, Math.min(3, length - 9 - i), Math.min(3, half - j + 1));
    }
  } else if (id === "profesional") {
    // Remaches y filos dorados
    bar(colors.stripe, r + 6, -half, length - 9, 1);
    bar(colors.stripe, r + 6, half, length - 9, 1);
    for (let i = 5; i < length - 11; i += 8) bar(colors.stripe, r + 6 + i, -1, 2, 3);
  } else {
    bar(colors.stripe, r + 6, -half + 1, length - 9, 2);
  }
  disc(ctx, INK, x, y, r);
  disc(ctx, colors.edge, x, y, r - 1);
  disc(ctx, colors.rim, x, y, r - (r > 20 ? 3 : 2));
  disc(ctx, colors.wall, x, y, r - (r > 20 ? 5 : 4));
  disc(ctx, colors.floor, x, y, r - (r > 20 ? 7 : 5));
  if (id === "acero" || id === "ceramica") {
    // Brillo
    const q = r - (r > 20 ? 12 : 8);
    for (let d = 0; d < 4; d++) rect(ctx, colors.rim, x - q * 0.75 + d * 2, y - q * 0.55 - d * 2, 2, 2);
  }
}

type Pose = {
  x: number;
  y: number;
  /** De 1 (cara de arriba) a -1 (dada la vuelta). */
  turn?: number;
  /** Más cerca de la cámara, más grande. */
  scale: number;
  /** Altura sobre la estufa, para separar la sombra. */
  height?: number;
};

function drawEgg(ctx: Ctx, recipe: Recipe, stage: 0 | 1, tone: number, { x: cx, y: cy, turn = 1, scale, height = 0 }: Pose) {
  const shape = recipe.shapes[stage];
  const rx = Math.max(1, Math.round(recipe.size[0] * scale));
  const ry = Math.max(1, Math.round(recipe.size[1] * scale * Math.abs(turn)));
  const layer = (dx: number, dy: number, shadow: boolean) => {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        const kind = shape(x / (rx + 0.5), y / (ry + 0.5));
        if (kind) rect(ctx, shadow ? INK : recipe.colors[kind][tone], cx + dx + x, cy + dy + y, 1, 1);
      }
    }
  };
  layer(1 + height * 10 * scale, 2 + height * 16 * scale, true);
  layer(0, 0, false);
}

/** Cuchara de madera dando vueltas. */
function drawSpoon(ctx: Ctx, { x, y, r }: Spot, t: number) {
  const angle = t * Math.PI * 4;
  const tipX = x + Math.cos(angle) * r * 0.35;
  const tipY = y + Math.sin(angle) * r * 0.35;
  for (let d = 0; d < r * 1.1; d++) {
    rect(ctx, "#503000", tipX + d * 0.6, tipY - d * 0.8, 4, 3);
    rect(ctx, "#e0b878", tipX + d * 0.6, tipY - d * 0.8, 3, 2);
  }
  disc(ctx, "#503000", tipX, tipY, Math.round(r * 0.14) + 1);
  disc(ctx, "#e0b878", tipX, tipY, Math.round(r * 0.14));
}

/** Burbujas de aceite que saltan mientras se fríe, y humo si se pasa. */
function drawFrying(ctx: Ctx, { x, y, r }: Spot, pan: Pan, good: Level["good"], time: number) {
  const bubbles = 4 + pan.flame * 3;
  for (let i = 0; i < bubbles; i++) {
    const beat = time * (1.5 + pan.flame * 0.6) + i * 0.37;
    const life = beat % 1;
    if (life > 0.6) continue;
    const angle = Math.floor(beat) * 2.3 + i * 2.4;
    const size = life < 0.3 ? 1 : 2;
    rect(ctx, "#fce8a0", x + Math.cos(angle) * r * 0.74, y + Math.sin(angle) * r * 0.74, size, size);
  }
  if (pan.cooked < good[0]) return;
  const color = pan.cooked > good[1] ? "#3c3c48" : "#d8e0f0";
  for (let i = 0; i < 5; i++) {
    const rise = (time * 0.7 + i / 5) % 1;
    const size = 2 + Math.round(rise * 3);
    rect(ctx, color, x + Math.cos(i * 2.4) * r * (0.3 + rise * 0.6), y + Math.sin(i * 2.4) * r * (0.3 + rise * 0.6), size, size);
  }
}

/** Un huevo de muestra con el color de un punto de cocción. */
export function drawSample(ctx: Ctx, recipe: Recipe, tone: number, x: number, y: number, scale: number) {
  drawEgg(ctx, recipe, tone >= 3 ? 1 : 0, tone, { x, y, scale });
}

/** Guía fija de colores de la receta, con un marco en el color que hay que esperar. */
function drawGuide(ctx: Ctx, { x, y, width, height }: Spot["guide"], pan: Pan) {
  rect(ctx, INK, x - 1, y - 1, width + 2, height + 2);
  rect(ctx, "#3c6470", x, y, width, height);
  if (pan.phase === "entering" && pan.phaseTime < 0) return;
  const cell = width / TONES.length;
  for (const tone of TONES) drawSample(ctx, pan.recipe, tone, Math.round(x + cell * (tone + 0.5)), y + Math.floor(height / 2), (cell - 3) / 66);
  const left = x + cell * (pan.stage === 0 ? 2 : 3);
  for (const [dx, dy, w, h] of [[0, 0, cell, 1], [0, height - 1, cell, 1], [0, 0, 1, height], [cell - 1, 0, 1, height]]) {
    rect(ctx, "#f8b800", left + dx, y + dy, w, h);
  }
}

/** Destello que avisa de que el huevo está perfecto. */
function drawGlint(ctx: Ctx, { x, y, r }: Spot, time: number) {
  const arm = Math.floor(time * 10) % 2 ? 5 : 3;
  for (const [dx, dy] of [[0.42, -0.4], [-0.5, 0.22]]) {
    const cx = Math.round(x + dx * r);
    const cy = Math.round(y + dy * r);
    rect(ctx, INK, cx - arm - 1, cy - 1, arm * 2 + 3, 3);
    rect(ctx, INK, cx - 1, cy - arm - 1, 3, arm * 2 + 3);
    rect(ctx, "#fcfc54", cx - arm, cy, arm * 2 + 1, 1);
    rect(ctx, "#fcfc54", cx, cy - arm, 1, arm * 2 + 1);
    rect(ctx, "#fcfc54", cx - 1, cy - 1, 3, 3);
  }
}

/** Salto con vuelta: el huevo se acerca a la cámara y vuelve a caer. */
function flipPose({ x, y, r }: Spot, t: number): Pose {
  const height = Math.sin(t * Math.PI);
  const scale = r / FULL_RADIUS;
  return { x, y: y - Math.round(height * 8 * scale), turn: Math.cos(t * Math.PI), scale: scale * (1 + height * 0.45), height };
}

function drawAction(ctx: Ctx, spot: Spot, recipe: Recipe, tone: number, t: number) {
  if (recipe.id === "frito") return drawEgg(ctx, recipe, 0, tone, flipPose(spot, t));
  const scale = spot.r / FULL_RADIUS;
  const stage = t < 0.5 ? 0 : 1;
  if (recipe.id === "revuelto") {
    const wobble = Math.round(Math.sin(t * 25) * 2);
    drawEgg(ctx, recipe, stage, tone, { x: spot.x + wobble, y: spot.y, scale });
    return drawSpoon(ctx, spot, t);
  }
  drawEgg(ctx, recipe, stage, tone, { x: spot.x, y: spot.y, scale, turn: stage ? 1 : 1 - t * 0.9 });
}

function drawContents(ctx: Ctx, spot: Spot, pan: Pan, config: Level, time: number) {
  const tone = toneOf(pan.stage, pan.cooked, config.good);
  const scale = spot.r / FULL_RADIUS;
  if (pan.phase === "leaving") {
    const t = Math.min(1, pan.phaseTime / LEAVE_SECONDS);
    const height = Math.sin(t * Math.PI);
    // Lo servido cae en el plato; lo que se echó a perder sale por el lado más cercano.
    const [toX, toY, size] = isFailure(pan.verdict)
      ? [spot.x > SCREEN_WIDTH / 2 ? SCREEN_WIDTH + 45 : -45, spot.y, scale]
      : [PLATE.x, PLATE.y, 0.34];
    drawEgg(ctx, pan.recipe, pan.stage, tone, {
      x: Math.round(spot.x + (toX - spot.x) * t),
      y: Math.round(spot.y + (toY - spot.y) * t),
      scale: scale + (size - scale) * t + height * 0.25 * scale,
      height,
    });
  } else if (pan.phase === "acting") {
    drawAction(ctx, spot, pan.recipe, tone, Math.min(1, pan.phaseTime / ACTION_SECONDS));
  } else if (pan.phase === "cooking") {
    const shake = Math.floor(time * 10) % 4 === 0 ? 1 : 0;
    drawEgg(ctx, pan.recipe, pan.stage, tone, { x: spot.x + shake, y: spot.y, scale });
    drawFrying(ctx, spot, pan, config.good, time);
    if (judge(pan.cooked, config) === "perfect") drawGlint(ctx, spot, time);
  } else if (pan.phaseTime >= 0) {
    const height = 1 - Math.min(1, pan.phaseTime / ENTER_SECONDS);
    drawEgg(ctx, pan.recipe, 0, 0, { x: spot.x, y: spot.y, scale: scale * (1 + height * 0.5), height });
  }
}

function moodOf({ pans, config }: World): Mood {
  const recent = pans.filter((pan) => pan.phase === "acting" || pan.phase === "leaving").map((pan) => pan.verdict);
  if (recent.some(isFailure)) return "angry";
  if (pans.some((pan) => pan.phase === "cooking" && pan.cooked > config.good[1])) return "worried";
  return recent.length > 0 ? "happy" : "calm";
}

/** Dibuja la partida. `plated` es el último huevo servido, que se queda en el plato. */
export function drawGame(ctx: Ctx, world: World, plated: Recipe | null, time: number) {
  const { pans, config } = world;
  const spots = layoutFor(pans.length);
  drawFloor(ctx);
  const watched = spots[mostCooked(world)];
  drawHen(ctx, 23, 23, moodOf(world), watched.x > 60 ? 1 : 0, time);
  drawPaper(ctx, 58, 0, 74, 41);
  for (let i = 0; i < LIVES; i++) drawFeather(ctx, 155 + i * 9, 40, i < world.lives);
  drawStove(ctx, spots, pans.map((pan) => pan.flame));
  drawPaper(ctx, 10, 253, 88, 21);
  if (plated) drawEgg(ctx, plated, 1, 3, { x: PLATE.x, y: PLATE.y, scale: 0.34 });
  pans.forEach((pan, i) => {
    drawFlames(ctx, spots[i], pan.flame, time);
    // La sartén da un tirón al lanzar.
    const tossed = pan.phase === "leaving" || (pan.phase === "acting" && pan.recipe.id === "frito");
    const kick = tossed ? Math.round(Math.max(0, 1 - pan.phaseTime / 0.2) * 3) : 0;
    drawCookware(ctx, world.cookware, { ...spots[i], x: spots[i].x + kick });
  });
  pans.forEach((pan, i) => drawGuide(ctx, spots[i].guide, pan));
  // Lo que vuela se dibuja al final, por encima de las demás sartenes.
  const flying = (pan: Pan) => pan.phase === "leaving";
  pans.forEach((pan, i) => !flying(pan) && drawContents(ctx, spots[i], pan, config, time));
  pans.forEach((pan, i) => flying(pan) && drawContents(ctx, spots[i], pan, config, time));
}

/** "+1" que sube desde el plato. `age` son los segundos desde que cayó el huevo. */
export function drawCoinGain(ctx: Ctx, age: number) {
  if (age < 0 || age > 0.8) return;
  const x = PLATE.x - 8;
  const y = Math.round(PLATE.y - 16 - age * 22);
  const plus = [[0, 3, 5, 1], [2, 1, 1, 5], [8, 0, 2, 7], [7, 1, 1, 1], [7, 6, 4, 1]];
  for (const [dx, dy, w, h] of plus) rect(ctx, INK, x + dx - 1, y + dy - 1, w + 2, h + 2);
  for (const [dx, dy, w, h] of plus) rect(ctx, "#f8d048", x + dx, y + dy, w, h);
  disc(ctx, INK, x + 17, y + 3, 5);
  disc(ctx, "#f8b800", x + 17, y + 3, 4);
  rect(ctx, PAPER, x + 16, y + 1, 3, 5);
}

/** Portada: una sartén que va haciendo cada receta. */
export function drawTitle(ctx: Ctx, cookware: Cookware, time: number) {
  const spots = layoutFor(1);
  drawFloor(ctx);
  drawHen(ctx, 23, 23, Math.floor(time / 2.4) % 2 ? "happy" : "calm", 1, time);
  drawPaper(ctx, 52, 0, 86, 41);
  drawStove(ctx, spots, [2]);
  drawFlames(ctx, spots[0], 2, time);
  drawCookware(ctx, cookware, spots[0]);
  const cycle = time / 2.4;
  const recipe = recipes[Math.floor(cycle) % recipes.length];
  const t = (cycle % 1) * 3 - 1;
  if (t > 0 && t < 1) drawAction(ctx, spots[0], recipe, 2, t);
  else drawEgg(ctx, recipe, t <= 0 ? 0 : 1, t <= 0 ? 1 : 3, { x: spots[0].x, y: spots[0].y, scale: 1 });
}
