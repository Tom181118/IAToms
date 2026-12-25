import { COLORS } from "./sprites";

/** Explosión de 8 bits, en píxeles de pantalla. Todo depende solo de `age` (segundos desde el choque). */
export const EXPLOSION_SECONDS = 1.1;

const PIXEL = 2;
const FRAMES_PER_SECOND = 15;
const BLAST_SECONDS = 0.55;

const BLASTS = [
  { x: 0, y: 0, delay: 0, size: 24 },
  { x: -12, y: -8, delay: 0.12, size: 15 },
  { x: 11, y: 6, delay: 0.2, size: 17 },
  { x: 7, y: -13, delay: 0.32, size: 13 },
  { x: -9, y: 10, delay: 0.42, size: 14 },
];

const FIRE = [COLORS.white, COLORS.yellow, COLORS.orange, COLORS.red];
const SMOKE = [COLORS.red, COLORS.brown, COLORS.steel];

const DEBRIS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.2;
  const speed = 55 + ((i * 53) % 55);
  return {
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 45,
    size: i % 3 === 0 ? 4 : 2,
    colorIndex: i % 4,
  };
});

const snap = (value: number) => Math.round(value / PIXEL) * PIXEL;

function drawBlast(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, progress: number) {
  const radius = size * (1 - (1 - progress) ** 3);
  const hole = progress > 0.5 ? radius * (progress - 0.5) * 2 : 0;
  const palette = progress > 0.55 ? SMOKE : FIRE;
  for (let dy = -snap(radius); dy <= radius; dy += PIXEL) {
    for (let dx = -snap(radius); dx <= radius; dx += PIXEL) {
      // Borde irregular pero fijo, como un sprite dibujado a mano.
      const rough = (Math.abs(dx * 7 + dy * 13) % 5) * 0.8;
      const distance = Math.hypot(dx, dy) + rough;
      if (distance > radius || distance < hole) continue;
      const band = progress < 0.12 ? 0 : Math.floor((distance / radius) * palette.length);
      ctx.fillStyle = palette[Math.min(band, palette.length - 1)];
      ctx.fillRect(x + dx, y + dy, PIXEL, PIXEL);
    }
  }
}

export function drawExplosion(ctx: CanvasRenderingContext2D, originX: number, originY: number, age: number, debris: string[]) {
  if (age >= EXPLOSION_SECONDS) return;
  const time = Math.floor(age * FRAMES_PER_SECOND) / FRAMES_PER_SECOND;

  const colors = [...debris, COLORS.white, COLORS.yellow];
  for (const piece of DEBRIS) {
    ctx.fillStyle = colors[piece.colorIndex % colors.length];
    const x = originX + piece.vx * time;
    const y = originY + piece.vy * time + 130 * time * time;
    ctx.fillRect(snap(x), snap(y), piece.size, piece.size);
  }
  for (const blast of BLASTS) {
    const progress = (time - blast.delay) / BLAST_SECONDS;
    if (progress < 0 || progress >= 1) continue;
    drawBlast(ctx, snap(originX + blast.x), snap(originY + blast.y), blast.size, Math.max(progress, 0.08));
  }
}

/** Sacudida vertical a saltos de píxel, que se apaga en medio segundo. */
export function shakeY(age: number) {
  const strength = Math.ceil(Math.max(0, 1 - age / 0.5) * 4);
  return Math.floor(age * 30) % 2 ? -strength : strength;
}
