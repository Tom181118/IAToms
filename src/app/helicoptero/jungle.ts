import { GROUND } from "./engine";
import { BLEED_TOP, mix, PIXEL_SCALE, SCREEN_WIDTH, type Sky } from "./sky";
import { COLORS } from "./sprites";

const GROUND_Y = GROUND / PIXEL_SCALE;
/** Cada capa se repite cada tantos píxeles. */
const TILE = 240;

type Paint = (x: number, y: number, width: number, height: number) => void;
type Tones = { base: string; light: string; dark: string };
type Layer = {
  speed: number;
  /** Cuánto verde se mezcla con el color del horizonte: lo cercano, más verde. */
  tint: number;
  draw: (ctx: CanvasRenderingContext2D, tones: Tones) => void;
};

/** Pinta con repetición, para que el borde derecho encaje con el izquierdo. */
function painter(ctx: CanvasRenderingContext2D, color: string): Paint {
  return (x, y, width, height) => {
    ctx.fillStyle = color;
    const left = ((Math.round(x) % TILE) + TILE) % TILE;
    ctx.fillRect(left, y, width, height);
    if (left + width > TILE) ctx.fillRect(left - TILE, y, width, height);
  };
}

function blob(paint: Paint, x: number, y: number, rx: number, ry: number) {
  for (let row = -ry; row <= ry; row++) {
    const half = Math.round(rx * Math.sqrt(1 - (row / (ry + 0.5)) ** 2)) + (row % 4 === 0 ? 1 : 0);
    paint(x - half, y + row, half * 2, 1);
  }
}

function leaves(paint: Paint, x: number, y: number, rx: number, ry: number) {
  for (let row = -ry + 2; row < ry / 3; row += 4) {
    const half = Math.round(rx * 0.75 * Math.sqrt(1 - (row / (ry + 0.5)) ** 2));
    for (let px = -half; px < half * 0.5; px += 9) paint(x + px + ((row * 3) % 5), y + row, 5, 2);
  }
}

/** Mar de copas en el horizonte, con árboles que sobresalen. */
function drawCanopy(ctx: CanvasRenderingContext2D, { base, light }: Tones) {
  const [body, shine] = [painter(ctx, base), painter(ctx, light)];
  ctx.fillStyle = base;
  ctx.fillRect(0, 66, TILE, GROUND_Y - 66);
  for (const [x, y] of [[34, 40], [118, 28], [196, 44]]) {
    body(x - 2, y, 5, 60);
    blob(body, x, y, 24, 9);
    blob(body, x + 8, y - 5, 13, 7);
    leaves(shine, x, y, 24, 9);
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 27 + 8;
    const y = 66 + ((i * 5) % 4) * 4;
    blob(body, x, y, 19, 12);
    leaves(shine, x, y, 19, 12);
  }
}

/** Troncos gigantes con copas anchas y lianas entre ellos. */
function drawGiants(ctx: CanvasRenderingContext2D, { base, light, dark }: Tones) {
  const [body, shine, shadow] = [painter(ctx, base), painter(ctx, light), painter(ctx, dark)];
  const trunks = [[22, 13], [84, 9], [138, 15], [204, 10]];
  for (const [x, width] of trunks) {
    shadow(x - width / 2, 92, width, GROUND_Y - 92);
    body(x - width / 2, 92, 3, GROUND_Y - 92);
    // Raíces tabulares.
    for (let row = 0; row < 40; row++) shadow(x - width / 2 - row / 3, GROUND_Y - 40 + row, width + (row * 2) / 3, 1);
  }
  trunks.forEach(([x], i) => {
    const y = 86 + (i % 2) * 14;
    blob(body, x, y, 33, 13);
    blob(body, x - 16, y - 7, 15, 9);
    blob(body, x + 15, y - 8, 17, 9);
    leaves(shine, x, y - 2, 33, 13);
    // Liana hasta el árbol siguiente.
    const next = i + 1 < trunks.length ? trunks[i + 1][0] : trunks[0][0] + TILE;
    for (let px = x; px < next; px++) {
      const t = (px - x) / (next - x);
      shadow(px, Math.round(y + 14 + 36 * 4 * t * (1 - t)), 1, 2);
    }
    for (const [offset, length] of [[-24, 34], [-13, 52], [18, 44], [27, 26]]) shadow(x + offset, y + 8, 1, length);
  });
}

/** Maleza: arbustos y hojas grandes en primer plano. */
function drawUndergrowth(ctx: CanvasRenderingContext2D, { base, light, dark }: Tones) {
  const [body, shine, shadow] = [painter(ctx, base), painter(ctx, light), painter(ctx, dark)];
  ctx.fillStyle = base;
  ctx.fillRect(0, 222, TILE, GROUND_Y - 222);
  for (let i = 0; i < 8; i++) {
    const x = i * 30 + 10;
    const y = 220 + ((i * 7) % 3) * 5;
    blob(body, x, y, 19, 13);
    leaves(shine, x, y, 19, 13);
  }
  for (let i = 0; i < 6; i++) {
    const x = i * 40 + 26;
    const height = 34 + ((i * 5) % 3) * 8;
    // Helecho: hojas curvas que salen del mismo punto.
    for (const side of [-1, 1]) {
      for (const spread of [9, 19]) {
        for (let row = 0; row < height; row++) {
          const t = row / height;
          const px = x + side * spread * t * t * 1.4;
          const paint = row % 4 === 0 ? shadow : shine;
          paint(px - 2, GROUND_Y - Math.round(height * (2 * t - t * t)), 4, 2);
        }
      }
    }
  }
}

const layers: Layer[] = [
  { speed: 0.12, tint: 0.42, draw: drawCanopy },
  { speed: 0.24, tint: 0.62, draw: drawGiants },
  { speed: 0.42, tint: 0.8, draw: drawUndergrowth },
];

/** Cada capa se dibuja una vez y solo se rehace cuando cambia la luz del día. */
const cache = new Map<Layer, { skyline: string; canvas: HTMLCanvasElement }>();

function tile(layer: Layer, skyline: string) {
  const cached = cache.get(layer);
  if (cached?.skyline === skyline) return cached.canvas;
  const canvas = cached?.canvas ?? document.createElement("canvas");
  // Fijar el tamaño también la borra.
  canvas.width = TILE;
  canvas.height = GROUND_Y;
  const base = mix(skyline, COLORS.leafDark, layer.tint);
  layer.draw(canvas.getContext("2d")!, {
    base,
    light: mix(base, COLORS.leafLight, 0.16),
    dark: mix(base, COLORS.black, 0.35),
  });
  cache.set(layer, { skyline, canvas });
  return canvas;
}

/** Selva de fondo. `rise`: píxeles que se sube, para usarla detrás del aeropuerto. */
export function drawJungle(ctx: CanvasRenderingContext2D, sky: Sky, distance: number, frame: number, rise = 0) {
  for (const layer of layers) {
    const canvas = tile(layer, sky.skyline);
    const scroll = Math.floor((distance * layer.speed) / PIXEL_SCALE) % TILE;
    for (let x = -scroll; x < SCREEN_WIDTH; x += TILE) ctx.drawImage(canvas, x, -rise);
  }
  if (sky.stars < 0.6) return;
  // Luciérnagas.
  ctx.fillStyle = sky.windows;
  for (let i = 0; i < 12; i++) {
    if ((Math.floor(frame / 6) + i) % 4 === 0) continue;
    const x = (((i * 53 - Math.floor(distance * 0.15)) % SCREEN_WIDTH) + SCREEN_WIDTH) % SCREEN_WIDTH;
    ctx.fillRect(x, 130 - rise + ((i * 29) % 110), 1, 1);
  }
}

/** Follaje oscuro que asoma por arriba, como si se volara dentro de la selva. */
export function drawOverhang(ctx: CanvasRenderingContext2D, distance: number) {
  const scroll = Math.floor((distance * 0.6) / PIXEL_SCALE);
  const first = Math.floor(scroll / 13) - 1;
  for (let i = first; i <= first + SCREEN_WIDTH / 13 + 2; i++) {
    const x = i * 13 - scroll;
    const drop = 7 + ((((i * 7) % 5) + 5) % 5) * 2;
    ctx.fillStyle = "#0c3c1c";
    ctx.fillRect(x - 1, -BLEED_TOP, 15, drop + BLEED_TOP - 3);
    ctx.fillRect(x + 2, drop - 3, 9, 4);
    ctx.fillStyle = "#1c6428";
    ctx.fillRect(x + 2, drop - 5, 6, 2);
    for (let row = 1; row < 6; row++) ctx.fillRect(x + ((((i * 5 + row * 3) % 9) + 9) % 9), drop - 5 - row * 11, 6, 2);
    if (i % 4 === 0) {
      ctx.fillStyle = "#0c3c1c";
      ctx.fillRect(x + 6, drop, 1, 16 + drop);
      ctx.fillRect(x + 5, drop + 14 + drop, 3, 3);
    }
  }
}
