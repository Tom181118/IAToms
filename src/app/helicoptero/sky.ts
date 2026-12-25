import { HEIGHT, WIDTH } from "./engine";
import { COLORS } from "./sprites";

/** Cada píxel de la pantalla de 8 bits equivale a 2 unidades del motor. */
export const PIXEL_SCALE = 2;
export const SCREEN_WIDTH = WIDTH / PIXEL_SCALE;
export const SCREEN_HEIGHT = HEIGHT / PIXEL_SCALE;
/** Lo que como mucho se ve por encima y por debajo de la zona de juego en pantallas altas. */
export const MAX_TOP = 60;
export const MAX_BOTTOM = 110;
/** Se dibuja un poco más, para que la sacudida no enseñe los bordes. */
export const BLEED_TOP = MAX_TOP + 8;
export const BLEED_BOTTOM = MAX_BOTTOM + 8;

/** Reparte las filas que sobran: algo de cielo arriba y más suelo abajo. */
export function marginsFor(rows: number) {
  const extra = Math.max(0, rows - SCREEN_HEIGHT);
  const top = Math.min(MAX_TOP, Math.round(extra * 0.35));
  return { top, bottom: Math.min(MAX_BOTTOM, extra - top) };
}

export type Sky = {
  /** Franjas del cielo, de arriba abajo. */
  bands: [string, string, string, string];
  cloud: string;
  skyline: string;
  windows: string;
  /** De 0 (ninguna) a 1 (todas). */
  stars: number;
};

const DAY: Sky = {
  bands: ["#2c94f0", "#54b4fc", "#88d0fc", "#c4ecfc"],
  cloud: "#fcfcfc",
  skyline: "#6c98cc",
  windows: "#94bce4",
  stars: 0,
};
const SUNSET: Sky = {
  bands: ["#5038b0", "#c04898", "#f87858", "#fcc060"],
  cloud: "#fca8a0",
  skyline: "#502860",
  windows: "#f8b800",
  stars: 0.2,
};
const NIGHT: Sky = {
  bands: ["#080830", "#10105c", "#1c1c80", "#3828a0"],
  cloud: "#24248c",
  skyline: "#06061c",
  windows: "#f8b800",
  stars: 1,
};
const DAWN: Sky = {
  bands: ["#3850b8", "#9878d8", "#fca8b0", "#fce0a0"],
  cloud: "#fcd8d8",
  skyline: "#58508c",
  windows: "#f8b800",
  stars: 0.2,
};
/** Anochecer fijo del aeropuerto. */
export const DUSK: Sky = {
  bands: [COLORS.night, COLORS.indigo, COLORS.purple, COLORS.orange],
  cloud: COLORS.indigo,
  skyline: COLORS.night,
  windows: COLORS.indigo,
  stars: 1,
};

/** Un día completo, en segundos de partida. */
export const CYCLE_SECONDS = 40;
const KEYFRAMES: [number, Sky][] = [
  [0, DAY],
  [10, DAY],
  [14, SUNSET],
  [17, SUNSET],
  [21, NIGHT],
  [33, NIGHT],
  [36, DAWN],
  [37, DAWN],
  [CYCLE_SECONDS, DAY],
];
const SUNRISE = 35;
const SUNSET_END = 19;

/** Los colores cambian a saltos, como al cambiar de paleta en una consola. */
const FADE_STEPS = 6;

export function mix(from: string, to: string, amount: number) {
  const channel = (color: string, i: number) => Number.parseInt(color.slice(i, i + 2), 16);
  const part = (i: number) =>
    Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${part(1)}${part(3)}${part(5)}`;
}

/** Colores del cielo tras `elapsed` segundos de partida. */
export function skyAt(elapsed: number): Sky {
  const time = elapsed % CYCLE_SECONDS;
  const next = KEYFRAMES.findIndex(([at]) => at > time);
  const [start, from] = KEYFRAMES[next - 1];
  const [end, to] = KEYFRAMES[next];
  const amount = Math.floor(((time - start) / (end - start)) * FADE_STEPS) / FADE_STEPS;
  if (from === to || amount === 0) return from;
  return {
    bands: from.bands.map((color, i) => mix(color, to.bands[i], amount)) as Sky["bands"],
    cloud: mix(from.cloud, to.cloud, amount),
    skyline: mix(from.skyline, to.skyline, amount),
    windows: mix(from.windows, to.windows, amount),
    stars: from.stars + (to.stars - from.stars) * amount,
  };
}

const BAND_Y = [-BLEED_TOP, 95, 165, 220];
const STARS = Array.from({ length: 36 }, (_, i) => ({ x: (i * 67 + 11) % SCREEN_WIDTH, y: ((i * i * 31 + i * 17 + 9) % 145) - MAX_TOP }));

export function drawSky(ctx: CanvasRenderingContext2D, sky: Sky, frame: number) {
  sky.bands.forEach((color, i) => {
    const y = BAND_Y[i];
    ctx.fillStyle = color;
    ctx.fillRect(0, y, SCREEN_WIDTH, SCREEN_HEIGHT - y);
    if (i === 0) return;
    // Tramado: mezcla dos colores alternando píxeles, cada vez más separados.
    for (let row = 1; row <= 3; row++) {
      for (let x = row % 2; x < SCREEN_WIDTH; x += 2 ** row) ctx.fillRect(x, y - row * 2, 1, 1);
    }
  });

  STARS.slice(0, Math.round(STARS.length * sky.stars)).forEach((star, i) => {
    ctx.fillStyle = (Math.floor(frame / 8) + i) % 7 === 0 ? COLORS.steel : COLORS.white;
    ctx.fillRect(star.x, star.y, 1, 1);
  });
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  for (let row = -radius; row <= radius; row++) {
    const half = Math.round(Math.sqrt((radius + 0.5) ** 2 - row ** 2));
    ctx.fillRect(x - half, y + row, half * 2, 1);
  }
}

export function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  disc(ctx, x, y, 10, COLORS.yellow);
  ctx.fillStyle = COLORS.orange;
  ctx.fillRect(x - 5, y - 5, 4, 3);
  ctx.fillRect(x + 3, y + 2, 4, 3);
  ctx.fillRect(x - 3, y + 5, 2, 2);
}

function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  const reach = 16 + (Math.floor(frame / 8) % 2);
  ctx.fillStyle = COLORS.yellow;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.fillRect(Math.round(x + Math.cos(angle) * reach) - 1, Math.round(y + Math.sin(angle) * reach) - 1, 2, 2);
  }
  disc(ctx, x, y, 11, COLORS.yellow);
  disc(ctx, x, y, 8, "#fcf080");
}

/** Sol o luna, que salen por la izquierda y se ponen por la derecha detrás de la ciudad. */
export function drawSunAndMoon(ctx: CanvasRenderingContext2D, elapsed: number, frame: number) {
  const time = elapsed % CYCLE_SECONDS;
  const isDay = time >= SUNRISE || time < SUNSET_END;
  const dayLength = CYCLE_SECONDS - SUNRISE + SUNSET_END;
  const progress = isDay
    ? ((time - SUNRISE + CYCLE_SECONDS) % CYCLE_SECONDS) / dayLength
    : (time - SUNSET_END) / (SUNRISE - SUNSET_END);
  const x = Math.round(15 + progress * (SCREEN_WIDTH - 30));
  const y = Math.round(225 - 180 * Math.sin(progress * Math.PI));
  if (isDay) drawSun(ctx, x, y, frame);
  else drawMoon(ctx, x, y);
}

const CLOUDS = [
  { x: 20, y: 62, width: 26 },
  { x: 95, y: 28, width: 34 },
  { x: 150, y: 88, width: 22 },
  { x: 215, y: 50, width: 30 },
];
const CLOUD_LOOP = 250;

export function drawClouds(ctx: CanvasRenderingContext2D, sky: Sky, distance: number) {
  const scroll = Math.floor((distance * 0.1) / PIXEL_SCALE);
  ctx.fillStyle = sky.cloud;
  for (const { x, y, width } of CLOUDS) {
    const left = ((((x - scroll) % CLOUD_LOOP) + CLOUD_LOOP) % CLOUD_LOOP) - 40;
    ctx.fillRect(left, y, width, 4);
    ctx.fillRect(left + 4, y - 3, width - 12, 3);
    ctx.fillRect(left + 9, y - 6, width - 20, 3);
  }
}
