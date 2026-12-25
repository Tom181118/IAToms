import { GROUND, HEIGHT, HELI_X, TOWER_WIDTH, WIDTH, type World } from "./engine";
import { drawExplosion, shake } from "./explosion";

const SKYLINE = [90, 140, 70, 170, 110, 150, 80, 125];
const SKYLINE_WIDTH = 60;

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, roofAtTop: boolean) {
  ctx.fillStyle = "#3b4763";
  ctx.fillRect(x, y, TOWER_WIDTH, height);
  ctx.fillStyle = "#fcd34d";
  const rows = Math.floor((height - 24) / 24);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 3; col++) {
      if ((row * 5 + col * 3) % 4 === 0) continue;
      const wy = roofAtTop ? y + 22 + row * 24 : y + height - 32 - row * 24;
      ctx.fillRect(x + 9 + col * 15, wy, 8, 10);
    }
  }
  ctx.fillStyle = "#64748b";
  ctx.fillRect(x - 3, roofAtTop ? y : y + height - 10, TOWER_WIDTH + 6, 10);
}

function drawHelicopter(ctx: CanvasRenderingContext2D, world: World, time: number) {
  ctx.save();
  ctx.translate(HELI_X, world.y);
  ctx.rotate(Math.max(-0.3, Math.min(0.4, world.velocity / 1200)));

  ctx.fillStyle = "#14b8a6";
  ctx.fillRect(-34, -4, 24, 5);
  ctx.fillRect(-36, -11, 5, 12);
  ctx.fillStyle = "#5eead4";
  ctx.beginPath();
  ctx.ellipse(2, 0, 19, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f2f3a";
  ctx.beginPath();
  ctx.ellipse(10, -2, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 15);
  ctx.lineTo(16, 15);
  ctx.moveTo(-6, 9);
  ctx.lineTo(-6, 15);
  ctx.moveTo(9, 9);
  ctx.lineTo(9, 15);
  ctx.moveTo(1, -10);
  ctx.lineTo(1, -16);
  ctx.stroke();

  const main = Math.cos(time * 45);
  const tail = time * 40;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1 - 28 * main, -16);
  ctx.lineTo(1 + 28 * main, -16);
  ctx.moveTo(-34 - 7 * Math.cos(tail), -10 - 7 * Math.sin(tail));
  ctx.lineTo(-34 + 7 * Math.cos(tail), -10 + 7 * Math.sin(tail));
  ctx.stroke();
  ctx.restore();
}

/** `crashAge`: segundos desde el choque. `calm`: sin sacudida ni destello, para quien pide menos movimiento. */
export function draw(ctx: CanvasRenderingContext2D, world: World, time: number, crashAge: number, calm: boolean) {
  ctx.save();
  if (world.crashed && !calm && crashAge < 0.5) {
    // Un poco de zoom para que la sacudida no enseñe los bordes.
    const { x, y } = shake(crashAge);
    ctx.translate(WIDTH / 2 + x, HEIGHT / 2 + y);
    ctx.scale(1.05, 1.05);
    ctx.translate(-WIDTH / 2, -HEIGHT / 2);
  }

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#111a3a");
  sky.addColorStop(0.65, "#5b3a6e");
  sky.addColorStop(1, "#e2795b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Fondo lejano, más lento que los edificios.
  ctx.fillStyle = "rgba(20, 20, 50, 0.45)";
  const scroll = world.distance * 0.25;
  const first = Math.floor(scroll / SKYLINE_WIDTH);
  for (let i = first; i <= first + WIDTH / SKYLINE_WIDTH + 1; i++) {
    const height = SKYLINE[i % SKYLINE.length];
    ctx.fillRect(i * SKYLINE_WIDTH - scroll, GROUND - height, SKYLINE_WIDTH - 6, height);
  }

  for (const { x, center, gap } of world.towers) {
    const top = center - gap / 2;
    const bottom = center + gap / 2;
    drawBuilding(ctx, x, 0, top, false);
    drawBuilding(ctx, x, bottom, GROUND - bottom, true);
  }

  ctx.fillStyle = "#1b2233";
  ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  ctx.fillStyle = "#fcd34d";
  for (let x = -(world.distance % 40); x < WIDTH; x += 40) ctx.fillRect(x, GROUND + 14, 20, 3);

  if (world.crashed) drawExplosion(ctx, HELI_X, world.y, crashAge);
  else drawHelicopter(ctx, world, time);
  ctx.restore();

  if (world.crashed && !calm && crashAge < 0.07) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}
