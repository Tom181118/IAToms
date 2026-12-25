import { type Ctx, disc, drawPaper, drawPin, type Kitchen, type Margin, PLATE, rect, SCREEN_HEIGHT, SCREEN_WIDTH, STOVE } from "./draw";
import { drawChef, drawStar } from "./chef";

/** La cocina del modo infinito: isla de mármol y roble, latón, grifo negro y sol de tarde en la pared. */
type Rgb = readonly [number, number, number];
const palette = (...hexes: string[]): Rgb[] => hexes.map((hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb);

/** De sombra a luz. */
const WALL = palette("#54432f", "#66523e", "#7b6551", "#957e67", "#bda78c", "#e6d6bd", "#f8f0e0");
const MARBLE = palette("#6e6256", "#8c7f71", "#aa9d8d", "#c4b8a7", "#dcd1c0", "#f2eadb");
const OAK = palette("#50381f", "#6e4f2f", "#906a40", "#ae8553", "#c89f6c", "#dcb988");
const RUG = palette("#3c2a24", "#74392a", "#a8583a", "#c9a886", "#46616a");
const LEAF = palette("#16281a", "#264228", "#3e6438", "#64904a", "#9cbc64");
const STEEL = palette("#1c1816", "#2e2824", "#4a423c");
const [CORD, BLACK] = ["#3a2e24", "#1c1816"];
const BRASS = { dark: "#7c5e30", base: "#bf9850", light: "#ecd294" };

/** Trama 4 × 4: mezcla dos tonos vecinos para que la luz se funda sin salirse de la paleta. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function tone(colors: readonly Rgb[], light: number, x: number, y: number) {
  const level = Math.min(1, Math.max(0, light)) * (colors.length - 1);
  const dither = (BAYER[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)] + 0.5) / 16;
  return colors[Math.min(colors.length - 1, Math.floor(level + dither))];
}

const mod = (value: number, size: number) => ((value % size) + size) % size;
const hash = (x: number, y: number) => mod(Math.sin(x * 127.1 + y * 311.7) * 43758.5453, 1);
function noise(x: number, y: number) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const [fx, fy] = [smooth(x - ix), smooth(y - iy)];
  const row = (dy: number) => hash(ix, iy + dy) * (1 - fx) + hash(ix + 1, iy + dy) * fx;
  return row(0) * (1 - fy) + row(1) * fy;
}
/** 1 dentro de una franja, 0 fuera, con el borde difuminado como la luz del sol. */
const band = (value: number, from: number, to: number, blur = 3) =>
  Math.min(1, Math.max(0, Math.min(value - from, to - value) / blur + 0.5));

/** Vetas del mármol, en diagonal. Se suma a la luz. */
function veins(x: number, y: number) {
  const bend = noise(x / 26, y / 26) * 26;
  const vein = Math.abs(mod(x * 0.5 + y + bend, 34) - 17);
  const thin = Math.abs(mod(x * 0.9 - y * 0.6 + bend * 1.5, 61) - 30);
  return noise(x / 15 + 9, y / 9) * 0.16 - 0.08 - (vein < 0.8 ? 0.2 : vein < 2.5 ? 0.07 : 0) - (thin < 0.6 ? 0.13 : 0);
}

/** Hojas de la planta por píxel, con el tallo en el origen: `clave → tono`. */
const CLUMPS = [
  [-3, -57, 9], [-15, -44, 12], [5, -46, 12], [20, -46, 11], [30, -38, 9], [-7, -34, 13], [11, -31, 13], [-21, -29, 10], [23, -27, 11], [0, -20, 12], [13, -14, 10], [-9, -9, 9], [5, -5, 9],
] as const;
const leafKey = (x: number, y: number) => x * 1000 + y;
const LEAVES = new Map<number, number>();
for (const [clump, [cx, cy, size]] of CLUMPS.entries()) {
  for (let leaf = 0; leaf < 17; leaf++) {
    const angle = leaf * 2.4 + clump;
    const length = size * (0.55 + hash(leaf, clump) * 0.6);
    const light = 0.15 + hash(clump, leaf + 7) * 0.45 + (Math.sin(angle) < 0 ? 0.25 : 0) + (Math.cos(angle) < 0 ? 0.1 : 0);
    for (let d = 1; d < length; d += 0.5) {
      const wide = d / length > 0.25 && d / length < 0.75 ? 1 : 0;
      const x = Math.round(cx + Math.cos(angle) * d);
      const y = Math.round(cy + Math.sin(angle) * d * 0.8 + (d * d) / 60);
      for (let w = 0; w <= wide; w++) LEAVES.set(leafKey(x, y + w), w ? light - 0.2 : light);
    }
  }
}
/** Plantas a la vista: la segunda solo aparece en pantallas anchas. */
const PLANTS = [{ x: 148, y: 110 }, { x: -78, y: 152 }];

/** Sol que entra por el ventanal, cortado por los marcos y la sombra de la planta. */
function sunOnWall(x: number, y: number) {
  const lx = mod(x + 62, 190);
  const tall = band(lx, 118, 178) * band(y, 58, 132);
  const slope = 88 - Math.max(0, lx - 32) * 0.45;
  const low = band(lx, -20, 104) * Math.max(band(y, slope, 101), band(y, 107, 140)) * (1 - band(lx, 24, 32) * band(y, 0, 92));
  const shade = PLANTS.some((plant) => LEAVES.has(leafKey(Math.round(x - plant.x + 45), Math.round(y - plant.y - 5)))) ? 0.12 : 1;
  return Math.max(tall, low) * shade;
}

/** La isla, en perspectiva: `u` a lo largo, `v` hacia el fondo y `down` bajo el canto de delante. */
const ISLAND = { x: 12, y: 127, slope: 0.16, lean: 0.9, rise: 0.28, depth: 60 };
const FACE = 78;
const project = (u: number, v: number) => ({ x: ISLAND.x + u + ISLAND.lean * v, y: ISLAND.y + ISLAND.slope * u - ISLAND.rise * v });

const inside = (value: number, from: number, to: number) => value >= from && value < to;
const COOKTOP = { u: 60, v: 9, length: 76, depth: 42 };
const BURNERS = [[17, 11], [57, 11], [17, 31], [57, 31]] as const;

function cooktop(u: number, v: number): string | null {
  const [cu, cv] = [u - COOKTOP.u, v - COOKTOP.v];
  if (!inside(cu, 0, COOKTOP.length) || !inside(cv, 0, COOKTOP.depth)) return null;
  if (cu < 1.5 || cv < 2 || cu > COOKTOP.length - 2.5 || cv > COOKTOP.depth - 3) return "#8a8078";
  for (const [bu, bv] of BURNERS) {
    const far = Math.hypot(cu - bu, (cv - bv) * 1.1);
    if (far < 3) return BRASS.dark;
    if (far < 6) return cv > bv ? BRASS.light : BRASS.base;
  }
  if (Math.abs(cu - COOKTOP.length / 2) < 4) return mod(cv, 4) < 2 ? "#57504a" : "#2e2824";
  const grate = BURNERS.some(([bu, bv]) => Math.abs(cu - bu) < 1.2 || Math.abs(cv - bv) < 1.6 || Math.abs(Math.abs(cu - bu) - 15) < 1.2);
  return grate ? BLACK : "#6a615a";
}

const toRgb = (hex: string) => palette(hex)[0];

function islandTop(x: number, y: number, u: number, v: number): Rgb {
  const top = cooktop(u, v);
  if (top) return toRgb(top);
  // Fregadero bajo el grifo
  if (inside(u, 14, 42) && inside(v, 22, 44)) return u < 16 || v > 41 ? toRgb("#574d44") : tone(STEEL, 0.5 - (v - 22) / 50, x, y);
  // Tabla de cortar
  if (inside(u, 24, 55) && inside(v, 3, 17)) return tone(OAK, u < 25.5 || v < 5 ? 0.62 : 0.92 - noise(u / 9, v * 1.4) * 0.14, x, y);
  const boardShade = inside(u, 27, 58) && inside(v, 0, 17) ? 0.22 : 0;
  const sun = Math.max(band(mod(u - v * 0.5, 120), -10, 34, 5), band(mod(u - v * 0.5, 120), 84, 112, 5));
  return tone(MARBLE, 0.56 + sun * 0.34 + veins(u * 1.1, v * 2) - boardShade, x, y);
}

function islandFace(x: number, y: number, u: number, down: number): Rgb {
  if (down < 4 || u < 3) return tone(MARBLE, (down < 1 ? 0.95 : 0.5) + veins(u, down) - down / 300, x, y);
  if (down > FACE - 6) return toRgb("#241a12");
  // Frente de mármol con las perillas, bajo la placa
  if (inside(u, 60, 136) && down < 25) return tone(MARBLE, 0.44 + veins(u, down * 1.5), x, y);
  const door = mod(u - 3, 33);
  if (door < 1 || inside(down, 24, 26) || (inside(u, 60, 136) && inside(down, 24, 27))) return toRgb("#33230f");
  return tone(OAK, 0.74 - (down / FACE) * 0.34 + (noise(Math.floor(x) * 0.7, y / 40) - 0.5) * 0.2 + (door < 2 ? 0.12 : 0), x, y);
}

/** Alfombra persa: cenefa, rombos y flecos. */
function rug(u: number, down: number, x: number, y: number): Rgb {
  const across = down - 98;
  const edge = mod(u, 8);
  if (across < 2) return RUG[3];
  if (across < 5) return RUG[0];
  if (across < 15) return Math.abs(edge - 4) + Math.abs(across - 10) < 4 ? RUG[edge > 3 && edge < 5 ? 3 : 2] : RUG[4];
  if (across < 18) return RUG[across < 16 ? 3 : 0];
  const [a, b] = [Math.abs(mod(u, 28) - 14), Math.abs(mod(across - 18, 28) - 14)];
  const ring = a + b;
  if (ring < 3) return RUG[3];
  if (ring < 7) return RUG[4];
  if (ring < 9) return RUG[3];
  if (ring > 12 && ring < 14) return RUG[2];
  return hash(x, y) > 0.86 ? RUG[0] : RUG[1];
}

function room(x: number, y: number): Rgb {
  for (const plant of PLANTS) {
    const [px, py] = [x - plant.x, y - plant.y];
    const leaf = LEAVES.get(leafKey(px, py));
    if (leaf !== undefined) return tone(LEAF, leaf, x, y);
    // Tronco y maceta tejida
    if (inside(py, -48, 1) && Math.abs(px - Math.round(Math.sin(py / 9) * 3)) < 1) return toRgb("#a88a60");
    if (inside(py, 0, 22) && Math.abs(px) < 13 - py / 6) return tone(MARBLE, 0.5 - px / 40 + (mod(px + (mod(py, 6) < 3 ? 0 : 3), 6) < 2 ? -0.3 : 0.08), x, y);
  }
  if (y >= 168) return floorOrRug(x, y);
  if (y >= 160) return tone(WALL, y === 160 ? 0.62 : 0.42, x, y);
  // La esquina de arriba queda en penumbra.
  const dusk = 0.2 + Math.min(0.2, Math.max(-0.16, y / 420)) + noise(x / 40, y / 30) * 0.05;
  return tone(WALL, dusk + sunOnWall(x, y) * (0.96 - dusk), x, y);
}

function floorOrRug(x: number, y: number): Rgb {
  const u = x - ISLAND.x;
  const down = y - ISLAND.y - ISLAND.slope * u;
  if (down >= 98) return rug(Math.floor(u), Math.floor(down), x, y);
  const plank = Math.floor(down / 7);
  if (mod(down, 7) < 0.9 || mod(u + plank * 37, 90) < 1) return OAK[0];
  return tone(OAK, 0.42 + hash(plank, 3) * 0.16 - (u > 0 && down < 90 ? 0.14 : 0), x, y);
}

function island(x: number, y: number): Rgb | null {
  const [px, py] = [x - ISLAND.x, y - ISLAND.y];
  const { slope, lean, rise, depth } = ISLAND;
  const v = (slope * px - py) / (slope * lean + rise);
  const u = px - lean * v;
  if (v > 0) return u >= 0 && v < depth ? islandTop(x, y, u, v) : null;
  const down = py - slope * px;
  if (px < 0) return null;
  return down < FACE ? islandFace(x, y, px, down) : floorOrRug(x, y);
}

/** Pinta una escena fija píxel a píxel una sola vez por tamaño de pantalla. */
function baked(paint: (x: number, y: number) => Rgb | null) {
  let canvas: HTMLCanvasElement | null = null;
  return (margin: Margin) => {
    const width = SCREEN_WIDTH + margin.x * 2;
    const height = SCREEN_HEIGHT + margin.y * 2;
    if (canvas?.width === width && canvas.height === height) return canvas;
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = paint(x - margin.x, y - margin.y);
        if (color) image.data.set([...color, 255], (y * width + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  };
}

const bakedRoom = baked(room);
const bakedIsland = baked(island);
/** La encimera vista desde arriba, con el sol y la sombra de la planta encima. */
const bakedCounter = baked((x, y) => {
  const across = x + y * 0.45;
  const sun = Math.max(band(mod(across, 170), 8, 74, 5), band(mod(across, 170), 86, 140, 5));
  const leaf = LEAVES.has(leafKey(Math.round(mod(x + 30, 200) / 1.7 - 40), Math.round(mod(y + 20, 170) / 1.7 - 75)));
  return tone(MARBLE, 0.52 + sun * (leaf ? 0.06 : 0.32) + veins(x, y), x, y);
});

/** Deja pintadas las escenas para que el primer deslizamiento no dé un tirón. */
export function prepareLoft(margin: Margin) {
  for (const scene of [bakedRoom, bakedIsland, bakedCounter]) scene(margin);
}

function drawLamp(ctx: Ctx, margin: Margin) {
  for (const x of [112, 196]) rect(ctx, CORD, x, -margin.y, 1, margin.y + 56 - (x - 96) * 0.13);
  for (let x = 96; x < 226; x++) {
    const y = Math.round(56 - (x - 96) * 0.13);
    rect(ctx, "#6a5238", x, y, 1, 1);
    rect(ctx, "#3a2c1e", x, y + 1, 1, 3);
    rect(ctx, "#f8d8a0", x, y + 4, 1, 1);
  }
}

function drawFaucet(ctx: Ctx) {
  const base = project(38, 47);
  const [x, y] = [Math.round(base.x), Math.round(base.y)];
  rect(ctx, BLACK, x - 3, y - 9, 7, 10);
  rect(ctx, BLACK, x + 3, y - 6, 7, 2);
  rect(ctx, BLACK, x - 1, y - 27, 3, 20);
  for (let step = 0; step <= 40; step++) {
    const angle = (step / 40) * Math.PI;
    rect(ctx, BLACK, x - 9 + Math.cos(angle) * 9, y - 27 - Math.sin(angle) * 10, 3, 3);
  }
  rect(ctx, BLACK, x - 19, y - 27, 4, 10);
  rect(ctx, "#6a5e54", x - 1, y - 26, 1, 17);
  rect(ctx, BRASS.base, x - 19, y - 20, 4, 1);
}

/** Óvalo de lado, para lo que se apoya en la encimera. */
function oval(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry: number) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    rect(ctx, color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

function drawIngredients(ctx: Ctx) {
  // Hierbas en el fregadero
  const herbs = project(26, 30);
  for (let i = 0; i < 15; i++) {
    const lean = (i - 7) * 0.12;
    for (let d = 0; d < 7 + hash(i, 1) * 7; d++) rect(ctx, d > 6 ? "#a8c468" : i % 3 ? "#64904a" : "#3e6438", herbs.x - 9 + i * 1.3 + lean * d, herbs.y + 2 - d, 1, 1);
  }
  // Huevos sobre la tabla
  for (const [u, v, color, light] of [[43, 12, "#c98f62", "#e4b48a"], [34, 11, "#f2e6d2", "#fffaf0"], [39, 7, "#dcb48c", "#f2d6b4"]] as const) {
    const { x, y } = project(u, v);
    oval(ctx, "#80603a", x + 1, y + 1, 5, 2);
    oval(ctx, color, x, y - 3, 4, 4);
    oval(ctx, light, x - 1, y - 4, 2, 2);
  }
}

/** Sartén con un huevo frito en el fuego de delante, y su vapor. */
function drawPanOnStove(ctx: Ctx, time: number) {
  const { x, y } = project(COOKTOP.u + 17, COOKTOP.v + 14);
  for (let d = 0; d < 20; d++) rect(ctx, d > 5 ? "#8a6038" : "#4a423c", x - 14 - d, y - 1 - d * 0.1, 1, 3);
  oval(ctx, BLACK, x, y, 15, 6);
  oval(ctx, "#5c524a", x, y - 2, 15, 5);
  oval(ctx, "#241e1a", x, y - 2, 13, 4);
  oval(ctx, "#fcf6ea", x, y - 2, 9, 3);
  oval(ctx, "#e89c18", x - 1, y - 3, 3, 1);
  for (let i = 0; i < 4; i++) {
    const rise = (time * 0.35 + i / 4) % 1;
    ctx.globalAlpha = 0.55 * (1 - rise);
    rect(ctx, "#fffaf0", x - 6 + i * 4 + Math.sin(rise * 6 + i) * 3, y - 8 - rise * 24, 2, 4);
  }
  ctx.globalAlpha = 1;
}

/** Motas de polvo que flotan en el haz de luz. */
function drawDust(ctx: Ctx, margin: Margin, time: number) {
  const width = SCREEN_WIDTH + margin.x * 2;
  for (let i = 0; i < 16; i++) {
    const x = Math.round(mod(hash(i, 2) * width + time * (1 + hash(i, 3) * 2), width) - margin.x);
    const y = Math.round(62 + mod(hash(i, 4) * 60 + Math.sin(time * 0.4 + i) * 5, 60));
    if (sunOnWall(x, y) > 0.8 && Math.sin(time + i * 2) > -0.3) rect(ctx, "#fffdf4", x, y, 1, 1);
  }
}

const PAPER_SHADE = "#6e6256";

/** Portada del modo infinito. `shift` son los píxeles que está corrida al pasar de un modo a otro. */
export function drawLoft(ctx: Ctx, margin: Margin, time: number, shift: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, margin.x + shift, margin.y);
  ctx.drawImage(bakedRoom(margin), -margin.x, -margin.y);
  drawDust(ctx, margin, time);
  drawLamp(ctx, margin);
  drawChef(ctx, 34, 89, Math.floor(time / 2.4) % 3 === 1 ? "happy" : "calm", 1, time);
  ctx.drawImage(bakedIsland(margin), -margin.x, -margin.y);
  drawIngredients(ctx);
  drawFaucet(ctx);
  drawPanOnStove(ctx, time);
  for (const u of [70, 80, 98, 116, 126]) {
    const { x, y } = project(u, 0);
    drawKnob(ctx, Math.round(x), Math.round(y) + 14, 3);
  }
  drawPaper(ctx, 52, 0, 86, 41, PAPER_SHADE);
  drawPin(ctx, 95, BRASS.base);
  ctx.restore();
}

function drawKnob(ctx: Ctx, x: number, y: number, r: number) {
  disc(ctx, "#5a4a3a", x + 1, y + 1, r);
  disc(ctx, BRASS.dark, x, y, r);
  disc(ctx, BRASS.base, x, y, r - 1);
  rect(ctx, BRASS.light, x - r + 2, y - r + 1, r, 1);
}

function drawBurner(ctx: Ctx, x: number, y: number, r: number) {
  // Parrilla de hierro con el quemador de latón en medio
  disc(ctx, "#8a8078", x, y, r + 2);
  disc(ctx, "#5c544d", x, y, r);
  disc(ctx, BRASS.dark, x, y, Math.round(r * 0.5));
  disc(ctx, BRASS.base, x, y, Math.round(r * 0.42));
  disc(ctx, BRASS.dark, x, y, Math.round(r * 0.2));
  rect(ctx, BLACK, x - r - 4, y - 1, r * 2 + 9, 3);
  rect(ctx, BLACK, x - 1, y - r - 4, 3, r * 2 + 9);
}

const HEAT = { low: "#4c7c98", high: "#b4502c", off: "#9c8f80" };

/** Decorado de la partida: placa de acero empotrada en el mármol. */
export const loft: Kitchen = {
  paperShade: PAPER_SHADE,
  guide: "#7a6b5a",
  pin: BRASS.base,
  cook(ctx, ...pose) {
    // Está detrás de la encimera: de la estufa para abajo no se ve.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, -40, 120, 40 + STOVE.top - 2);
    ctx.clip();
    drawChef(ctx, ...pose);
    ctx.restore();
  },
  life: drawStar,
  cloth: { handle: "#6c7a48", stripe: "#a8b084" },
  floor(ctx, margin) {
    ctx.setTransform(1, 0, 0, 1, margin.x, margin.y);
    ctx.drawImage(bakedCounter(margin), -margin.x, -margin.y);
  },
  stove(ctx, spots, flames) {
    const { side, top, panel, bottom } = STOVE;
    const width = SCREEN_WIDTH - side * 2;
    rect(ctx, PAPER_SHADE, side + 1, top + 2, width + 1, bottom - top + 1);
    rect(ctx, BLACK, side - 1, top - 2, width + 2, bottom - top + 2);
    rect(ctx, "#a89d90", side + 1, top, width - 2, panel - top - 1);
    for (let y = top + 2; y < panel - 2; y += 4) rect(ctx, "#b4a99c", side + 1, y, width - 2, 1);
    if (spots.length === 1) for (const y of [112, 204]) drawBurner(ctx, 152, y, 13);
    if (spots.length === 3) for (const x of [26, 154]) drawBurner(ctx, x, 204, 12);
    for (const s of spots) drawBurner(ctx, s.x, s.y, s.r + 3);

    // Frente de roble con una perilla de latón por sartén
    rect(ctx, "#c89f6c", side, panel, width, bottom - panel - 2);
    rect(ctx, "#dcb988", side, panel, width, 2);
    for (let i = 0; i < 9; i++) rect(ctx, "#ae8553", side + hash(i, 5) * (width - 40), panel + 4 + (i % 5) * 2, 18 + hash(i, 6) * 20, 1);
    flames.forEach((flame, i) => {
      const x = Math.round(side + (width / flames.length) * (i + 0.5)) - 7;
      const y = panel + 7;
      drawKnob(ctx, x, y, 6);
      const [dx, dy] = { 1: [-4, 0], 2: [0, -4], 3: [4, 0] }[flame];
      rect(ctx, BLACK, x + Math.min(0, dx), y + Math.min(0, dy), Math.abs(dx) + 1, Math.abs(dy) + 1);
      for (const level of [1, 2, 3]) {
        rect(ctx, level > flame ? HEAT.off : flame === 3 ? HEAT.high : HEAT.low, x + 6 + level * 4, y + 6 - level * 4, 3, level * 4);
      }
    });

    // Plato de gres sobre una tabla de roble
    const { x, y, r } = PLATE;
    rect(ctx, PAPER_SHADE, x - r - 2, y - r + 1, r * 2 + 6, r * 2 + 3);
    rect(ctx, "#906a40", x - r - 3, y - r - 1, r * 2 + 6, r * 2 + 3);
    rect(ctx, "#c89f6c", x - r - 2, y - r, r * 2 + 4, r * 2 + 1);
    for (let i = 2; i < r * 2; i += 6) rect(ctx, "#ae8553", x - r - 2, y - r + i, r * 2 + 4, 1);
    disc(ctx, "#7c6a56", x, y, r - 1);
    disc(ctx, "#d6c6b0", x, y, r - 2);
    disc(ctx, "#f2eadb", x, y, r - 4);
  },
};
