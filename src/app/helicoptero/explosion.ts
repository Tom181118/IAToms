/** Explosión pixelada estilo 16 bits. Todo depende solo de `age` (segundos desde el choque). */
export const EXPLOSION_SECONDS = 1.1;

const PIXEL = 4;
const FRAMES_PER_SECOND = 20;
const BLAST_SECONDS = 0.55;

const BLASTS = [
  { x: 0, y: 0, delay: 0, size: 46 },
  { x: -24, y: -16, delay: 0.12, size: 28 },
  { x: 22, y: 12, delay: 0.2, size: 32 },
  { x: 14, y: -26, delay: 0.32, size: 24 },
  { x: -18, y: 20, delay: 0.42, size: 26 },
];

const FIRE = ["#ffffff", "#fff3a0", "#ffc233", "#f97316", "#c81e1e"];
const SMOKE = ["#f97316", "#c81e1e", "#6b4a4a", "#4b4b5a", "#33334a"];

const DEBRIS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.2;
  const speed = 110 + ((i * 53) % 110);
  return {
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 90,
    size: i % 3 === 0 ? 8 : 4,
    color: ["#5eead4", "#14b8a6", "#cbd5e1", "#ffc233"][i % 4],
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
      const rough = (Math.abs(dx * 7 + dy * 13) % 5) * 1.6;
      const distance = Math.hypot(dx, dy) + rough;
      if (distance > radius || distance < hole) continue;
      const band = progress < 0.12 ? 0 : Math.floor((distance / radius) * palette.length);
      ctx.fillStyle = palette[Math.min(band, palette.length - 1)];
      ctx.fillRect(x + dx, y + dy, PIXEL, PIXEL);
    }
  }
}

export function drawExplosion(ctx: CanvasRenderingContext2D, originX: number, originY: number, age: number) {
  if (age >= EXPLOSION_SECONDS) return;
  const time = Math.floor(age * FRAMES_PER_SECOND) / FRAMES_PER_SECOND;

  for (const piece of DEBRIS) {
    ctx.fillStyle = piece.color;
    const x = originX + piece.vx * time;
    const y = originY + piece.vy * time + 260 * time * time;
    ctx.fillRect(snap(x), snap(y), piece.size, piece.size);
  }
  for (const blast of BLASTS) {
    const progress = (time - blast.delay) / BLAST_SECONDS;
    if (progress < 0 || progress >= 1) continue;
    drawBlast(ctx, snap(originX + blast.x), snap(originY + blast.y), blast.size, Math.max(progress, 0.08));
  }
}

/** Sacudida de cámara, que se apaga en medio segundo. */
export function shake(age: number) {
  const strength = Math.max(0, 1 - age / 0.5) * 7;
  const frame = Math.floor(age * 30);
  return { x: (frame % 2 ? -1 : 1) * strength, y: (frame % 3 ? 0.6 : -0.6) * strength };
}
