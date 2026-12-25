import { type Recipe, recipes, TONES, toneOf } from "./eggs";
import { ACTION_SECONDS, ENTER_SECONDS, type Flame, isFailure, judge, LEAVE_SECONDS, type Pan, type World } from "./engine";
import type { Level } from "./levels";

/** La cocina vista desde arriba. */
export const SCREEN_WIDTH = 180;
export const SCREEN_HEIGHT = 280;

const STOVE_Y = 52;
const PANEL_Y = 229;
const COUNTER_Y = 247;
const PLATE = { x: 154, y: 263, r: 14 };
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
  [spot(46, 132, 34, "down", 80, 66, 16), spot(134, 132, 34, "down", 80, 66, 16)],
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

function tiles(ctx: Ctx, y: number, height: number) {
  rect(ctx, "#2038a0", 0, y, SCREEN_WIDTH, height);
  for (let row = y; row < y + height; row += 18) rect(ctx, "#182878", 0, row, SCREEN_WIDTH, 1);
  for (let x = 0; x < SCREEN_WIDTH; x += 18) rect(ctx, "#182878", x, y, 1, height);
}

function drawBurner(ctx: Ctx, x: number, y: number, r: number) {
  disc(ctx, "#7c7c8c", x, y, r + 2);
  disc(ctx, "#34343c", x, y, r);
  disc(ctx, "#5c5c6c", x, y, Math.round(r * 0.45));
  disc(ctx, "#18181f", x, y, Math.round(r * 0.25));
  rect(ctx, "#0b0b14", x - r - 4, y - 1, r * 2 + 9, 3);
  rect(ctx, "#0b0b14", x - 1, y - r - 4, 3, r * 2 + 9);
}

const flameColor = (flame: Flame) => (flame === 3 ? "#f8b800" : "#58d8fc");

function drawStove(ctx: Ctx, spots: readonly Spot[], flames: readonly Flame[]) {
  tiles(ctx, 0, STOVE_Y);
  rect(ctx, "#0b0b14", 0, STOVE_Y - 2, SCREEN_WIDTH, 2);
  rect(ctx, "#a4a4b0", 0, STOVE_Y, SCREEN_WIDTH, PANEL_Y - STOVE_Y);
  rect(ctx, "#fcfcfc", 0, STOVE_Y, SCREEN_WIDTH, 2);
  if (spots.length === 1) for (const y of [106, 206]) drawBurner(ctx, 154, y, 14);
  if (spots.length === 3) for (const x of [24, 156]) drawBurner(ctx, x, 204, 12);
  for (const s of spots) drawBurner(ctx, s.x, s.y, s.r + 3);

  // Una perilla por sartén, con su nivel de fuego
  rect(ctx, "#0b0b14", 0, PANEL_Y - 1, SCREEN_WIDTH, 1);
  rect(ctx, "#d82800", 0, PANEL_Y, SCREEN_WIDTH, COUNTER_Y - PANEL_Y);
  rect(ctx, "#f87858", 0, PANEL_Y, SCREEN_WIDTH, 2);
  flames.forEach((flame, i) => {
    const x = Math.round((SCREEN_WIDTH / flames.length) * (i + 0.5)) - 6;
    const y = PANEL_Y + 10;
    disc(ctx, "#0b0b14", x, y, 6);
    disc(ctx, "#34343c", x, y, 4);
    const [dx, dy] = { 1: [-4, 0], 2: [0, -4], 3: [4, 0] }[flame];
    rect(ctx, flameColor(flame), x + dx - 1, y + dy - 1, 3, 3);
    for (const level of [1, 2, 3]) {
      rect(ctx, level <= flame ? flameColor(flame) : "#0b0b14", x + 6 + level * 4, y + 6 - level * 4, 3, level * 4);
    }
  });

  // Encimera con el plato para servir
  tiles(ctx, COUNTER_Y, SCREEN_HEIGHT - COUNTER_Y);
  rect(ctx, "#0b0b14", 0, COUNTER_Y, SCREEN_WIDTH, 2);
  disc(ctx, "#0b0b14", PLATE.x + 1, PLATE.y + 2, PLATE.r);
  disc(ctx, "#fcfcfc", PLATE.x, PLATE.y, PLATE.r);
  disc(ctx, "#6888fc", PLATE.x, PLATE.y, PLATE.r - 2);
  disc(ctx, "#fcfcfc", PLATE.x, PLATE.y, PLATE.r - 3);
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

function drawPan(ctx: Ctx, { x, y, r, handle }: Spot) {
  // `along` se aleja del centro; `across` es el grosor del mango.
  const bar = (color: string, along: number, across: number, length: number, thick: number) => {
    if (handle === "right") rect(ctx, color, x + along, y + across, length, thick);
    else if (handle === "left") rect(ctx, color, x - along - length, y + across, length, thick);
    else rect(ctx, color, x + across, y + along, thick, length);
  };
  const thick = r > 30 ? 11 : 9;
  const half = (thick - 1) / 2;
  const length = Math.round(r * 1.2);
  bar("#0b0b14", r - 4, -half - 1, length + 2, thick + 2);
  bar("#7c7c8c", r - 4, -half + 1, 10, thick - 2);
  bar("#a86020", r + 6, -half, length - 9, thick);
  bar("#e0b878", r + 6, -half, length - 9, 3);
  disc(ctx, "#0b0b14", x, y, r);
  disc(ctx, "#8c8c9c", x, y, r - 1);
  disc(ctx, "#4c4c58", x, y, r - 3);
  disc(ctx, "#18181f", x, y, r - 5);
  disc(ctx, "#2c2c36", x, y, r - 7);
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
        if (kind) rect(ctx, shadow ? "#0b0b14" : recipe.colors[kind][tone], cx + dx + x, cy + dy + y, 1, 1);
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
  rect(ctx, "#0b0b14", x - 1, y - 1, width + 2, height + 2);
  rect(ctx, "#5c6888", x, y, width, height);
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
    rect(ctx, "#0b0b14", cx - arm - 1, cy - 1, arm * 2 + 3, 3);
    rect(ctx, "#0b0b14", cx - 1, cy - arm - 1, 3, arm * 2 + 3);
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

/** Dibuja la partida. `plated` es el último huevo servido, que se queda en el plato. */
export function drawGame(ctx: Ctx, world: World, plated: Recipe | null, time: number) {
  const { pans, config } = world;
  const spots = layoutFor(pans.length);
  drawStove(ctx, spots, pans.map((pan) => pan.flame));
  if (plated) drawEgg(ctx, plated, 1, 3, { x: PLATE.x, y: PLATE.y, scale: 0.34 });
  pans.forEach((pan, i) => {
    drawFlames(ctx, spots[i], pan.flame, time);
    // La sartén da un tirón al lanzar.
    const tossed = pan.phase === "leaving" || (pan.phase === "acting" && pan.recipe.id === "frito");
    const kick = tossed ? Math.round(Math.max(0, 1 - pan.phaseTime / 0.2) * 3) : 0;
    drawPan(ctx, { ...spots[i], x: spots[i].x + kick });
  });
  pans.forEach((pan, i) => drawGuide(ctx, spots[i].guide, pan));
  // Lo que vuela se dibuja al final, por encima de las demás sartenes.
  const flying = (pan: Pan) => pan.phase === "leaving";
  pans.forEach((pan, i) => !flying(pan) && drawContents(ctx, spots[i], pan, config, time));
  pans.forEach((pan, i) => flying(pan) && drawContents(ctx, spots[i], pan, config, time));
}

/** Portada: una sartén que va haciendo cada receta. */
export function drawTitle(ctx: Ctx, time: number) {
  const spots = layoutFor(1);
  drawStove(ctx, spots, [2]);
  drawFlames(ctx, spots[0], 2, time);
  drawPan(ctx, spots[0]);
  const cycle = time / 2.4;
  const recipe = recipes[Math.floor(cycle) % recipes.length];
  const t = (cycle % 1) * 3 - 1;
  if (t > 0 && t < 1) drawAction(ctx, spots[0], recipe, 2, t);
  else drawEgg(ctx, recipe, t <= 0 ? 0 : 1, t <= 0 ? 1 : 3, { x: spots[0].x, y: spots[0].y, scale: 1 });
}
