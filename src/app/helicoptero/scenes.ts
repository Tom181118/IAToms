import { drawJungle, drawOverhang } from "./jungle";
import type { Level } from "./levels";
import { drawSky, DUSK, SCREEN_HEIGHT, SCREEN_WIDTH } from "./sky";
import { COLORS } from "./sprites";
import { drawVehicle, type Vehicle } from "./vehicles";

type Rect = (x: number, y: number, width: number, height: number, color: string) => void;

function painter(ctx: CanvasRenderingContext2D): Rect {
  return (x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
}

const APRON_Y = 158;

function drawTerminal(rect: Rect) {
  rect(0, 126, 112, 32, COLORS.black);
  rect(0, 127, 111, 31, COLORS.slate);
  rect(0, 123, 115, 5, COLORS.black);
  rect(0, 124, 114, 3, COLORS.white);
  // Cristalera iluminada con siluetas de asientos.
  rect(0, 132, 107, 13, COLORS.black);
  for (let x = 1; x < 104; x += 9) {
    rect(x, 133, 8, 11, COLORS.yellow);
    rect(x, 133, 8, 3, COLORS.sand);
    if (x % 2) rect(x + 2, 140, 4, 4, COLORS.bronze);
  }
  for (const x of [14, 50, 86]) {
    rect(x, 148, 10, 10, COLORS.black);
    rect(x + 1, 149, 8, 9, COLORS.glassDark);
  }
}

function drawControlTower(rect: Rect, frame: number) {
  rect(140, 102, 14, 56, COLORS.black);
  rect(141, 102, 12, 56, COLORS.gray);
  rect(149, 102, 4, 56, COLORS.steel);
  for (let y = 110; y < 150; y += 11) rect(144, y, 3, 5, COLORS.night);
  // Cabina más ancha por arriba, con ventanales.
  for (let row = 0; row < 14; row++) {
    const half = 15 - Math.floor(row / 4);
    rect(147 - half, 89 + row, half * 2, 1, COLORS.black);
    if (row > 1 && row < 12) rect(148 - half, 89 + row, half * 2 - 2, 1, row < 9 ? COLORS.glassLight : COLORS.white);
  }
  for (const x of [138, 146, 154]) rect(x, 91, 1, 7, COLORS.black);
  rect(131, 86, 32, 4, COLORS.black);
  rect(132, 87, 30, 2, COLORS.red);
  rect(146, 76, 2, 10, COLORS.gray);
  rect(145, 73, 4, 4, Math.floor(frame / 8) % 2 ? COLORS.red : COLORS.brown);
}

function drawWindsock(rect: Rect, frame: number) {
  rect(121, 134, 1, 24, COLORS.gray);
  const wave = Math.floor(frame / 5) % 2;
  [COLORS.red, COLORS.white, COLORS.red].forEach((color, i) => {
    rect(122 + i * 4, 134 + (i === 2 ? wave : 0), 4, 5 - i, color);
  });
}

/** Selva que se come el aeropuerto: enredaderas en la terminal y palmeras alrededor. */
function drawOvergrowth(rect: Rect) {
  for (let x = 0; x < 112; x += 5) {
    const drop = 3 + ((x * 7) % 11);
    rect(x, 121, 6, 4, x % 2 ? COLORS.leaf : COLORS.leafDark);
    rect(x + 1, 125, 2, drop, COLORS.leafDark);
    if (x % 3 === 0) rect(x + 1, 125 + drop, 3, 2, COLORS.leaf);
  }
  for (const [x, top] of [[122, 112], [171, 98]]) {
    for (let y = top; y < APRON_Y; y++) {
      rect(x - 2, y, 5, 1, COLORS.black);
      rect(x - 1, y, 3, 1, y % 5 ? COLORS.bronze : COLORS.brown);
    }
    // Primero todo el borde y luego el verde, para que una hoja no tape a otra.
    for (const outline of [true, false]) {
      for (const side of [-1, 1]) {
        for (const curve of [0.03, 0.12]) {
          for (let i = 0; i < 15; i++) {
            const y = Math.round(top - i * 0.6 + i * i * curve);
            if (outline) rect(x + side * i - 1, y - 1, 3, 5, COLORS.black);
            else rect(x + side * i, y, 1, 3, i % 3 ? COLORS.leaf : COLORS.leafLight);
          }
        }
      }
    }
  }
  for (let x = 0; x < SCREEN_WIDTH; x += 7) {
    const height = 3 + ((x * 5) % 4);
    rect(x, APRON_Y - height, 5, height, COLORS.leafDark);
    rect(x + 1, APRON_Y - height + 1, 2, height - 1, COLORS.leaf);
  }
}

/** Altura del centro de la nave para que se apoye en `floor`. */
const parkedY = ({ rows, center }: Vehicle, floor: number) => floor - (rows.length - center.y);

/** Altura de la nave parada en la pista del aeropuerto. */
export const parkedOn = (ship: Vehicle) => parkedY(ship, APRON_Y + 16);

/** Pantalla de inicio: la nave elegida espera en la pista del aeropuerto, que cambia con el nivel. */
export function drawAirport(ctx: CanvasRenderingContext2D, top: number, level: Level, ship: Vehicle, time: number, pose: { x: number; y: number; tilt: -1 | 0 | 1 } = { x: 74, y: parkedOn(ship), tilt: 0 }) {
  const frame = Math.floor(time * 20);
  const rect = painter(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, top);
  drawSky(ctx, DUSK, frame);
  const inJungle = level.id === "selva";
  if (inJungle) drawJungle(ctx, DUSK, 0, frame, 20);
  drawTerminal(rect);
  drawControlTower(rect, frame);
  drawWindsock(rect, frame);
  if (inJungle) {
    drawOvergrowth(rect);
    drawOverhang(ctx, 0);
  }

  rect(0, APRON_Y, SCREEN_WIDTH, SCREEN_HEIGHT - APRON_Y, COLORS.slateDark);
  rect(0, APRON_Y, SCREEN_WIDTH, 1, COLORS.black);
  rect(0, APRON_Y + 19, SCREEN_WIDTH, 1, COLORS.yellow);
  rect(0, APRON_Y + 24, SCREEN_WIDTH, SCREEN_HEIGHT, COLORS.black);
  for (let x = 4; x < SCREEN_WIDTH; x += 40) rect(x, 230, 22, 3, COLORS.white);
  // Luces de pista que se encienden en secuencia.
  for (let i = 0; i < 9; i++) {
    const on = Math.floor(frame / 3) % 9 === i;
    rect(8 + i * 20, APRON_Y + 23, 2, 2, on ? COLORS.white : COLORS.glass);
  }
  drawVehicle(ctx, ship, pose.x, pose.y, pose.tilt, frame, false);
}

const FLOOR_Y = 212;

/** Tienda: hangar con la nave elegida en exposición. `extra`: filas de más en pantallas altas; se las queda la pared, entre el techo y el suelo. */
export function drawHangar(ctx: CanvasRenderingContext2D, extra: number, ship: Vehicle, time: number) {
  const frame = Math.floor(time * 20);
  const rect = painter(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Pared de chapa ondulada.
  rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT + extra, COLORS.slateDark);
  for (let x = 0; x < SCREEN_WIDTH; x += 6) rect(x, 0, 1, FLOOR_Y + extra, COLORS.night);

  // Techo en arco: noche por fuera, viga por dentro.
  for (let x = 0; x < SCREEN_WIDTH; x += 2) {
    const offset = (x + 1 - SCREEN_WIDTH / 2) / (SCREEN_WIDTH / 2);
    const y = Math.round(34 - 30 * Math.sqrt(1 - offset * offset));
    rect(x, 0, 2, y, COLORS.black);
    rect(x, y, 2, 3, COLORS.gray);
    rect(x, y + 3, 2, 1, COLORS.black);
  }
  // Cercha y lámparas.
  rect(0, 36, SCREEN_WIDTH, 2, COLORS.gray);
  rect(0, 38, SCREEN_WIDTH, 1, COLORS.black);
  for (let x = 0; x < SCREEN_WIDTH; x++) rect(x, 26 + Math.abs((x % 20) - 10), 1, 1, COLORS.gray);

  // Suelo con banda de seguridad, pegado al borde de abajo.
  ctx.setTransform(1, 0, 0, 1, 0, extra);
  rect(0, FLOOR_Y, SCREEN_WIDTH, SCREEN_HEIGHT - FLOOR_Y, COLORS.steel);
  rect(0, FLOOR_Y, SCREEN_WIDTH, 4, COLORS.black);
  for (let x = 0; x < SCREEN_WIDTH; x += 8) {
    for (let i = 0; i < 4; i++) rect(x + i, FLOOR_Y + i, 4, 1, COLORS.yellow);
  }
  for (let y = FLOOR_Y + 14; y < SCREEN_HEIGHT; y += 14) rect(0, y, SCREEN_WIDTH, 1, COLORS.slateDark);

  // Foco sobre la nave.
  for (let row = -5; row <= 5; row++) {
    const half = Math.round(36 * Math.sqrt(1 - (row / 5.5) ** 2));
    rect(90 - half, 240 + row, half * 2, 1, COLORS.gray);
  }

  // Cajas y bidón.
  for (const [x, y] of [[6, 230], [22, 230], [13, 216]]) {
    rect(x, y, 15, 14, COLORS.black);
    rect(x + 1, y + 1, 13, 12, COLORS.bronze);
    rect(x + 1, y + 1, 13, 2, COLORS.sand);
    for (let i = 0; i < 9; i++) rect(x + 3 + i, y + 3 + i, 1, 1, COLORS.brown);
  }
  rect(154, 224, 14, 20, COLORS.black);
  rect(155, 225, 12, 18, COLORS.red);
  rect(155, 225, 3, 18, COLORS.orange);
  rect(155, 231, 12, 1, COLORS.black);
  rect(155, 237, 12, 1, COLORS.black);

  drawVehicle(ctx, ship, 90, parkedY(ship, 240), 0, frame, false);
}
