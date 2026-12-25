import { drawJungleTree } from "./jungle-trees";
import { drawBurj, drawJinMao, drawJpMorgan, drawPetronas, drawShanghai, type Put } from "./landmarks";
import { halfWidth, type Kind, TOWER_WIDTH } from "./shapes";
import { COLORS } from "./sprites";

const WIDTH = TOWER_WIDTH / 2;
const CENTER = WIDTH / 2;

function drawBuilding(put: Put, length: number) {
  put(0, 0, WIDTH, length, COLORS.black);
  put(1, 0, WIDTH - 2, length, COLORS.brick);
  put(1, 0, 2, length, COLORS.brickLight);
  put(WIDTH - 4, 0, 3, length, COLORS.brickDark);
  for (let row = 0; row * 12 + 20 < length; row++) {
    for (let col = 0; col < 3; col++) {
      put(4 + col * 7, 12 + row * 12, 5, 7, COLORS.black);
      put(5 + col * 7, 13 + row * 12, 3, 5, (row * 5 + col * 3) % 4 === 0 ? COLORS.brickDark : COLORS.yellow);
    }
  }
  put(0, 0, WIDTH, 7, COLORS.black);
  put(1, 1, WIDTH - 2, 5, COLORS.gray);
  put(1, 1, WIDTH - 2, 1, COLORS.white);
  put(1, 4, WIDTH - 2, 2, COLORS.steel);
}

function drawRadio(put: Put, length: number) {
  put(CENTER - 1, 0, 2, 12, COLORS.gray);
  // Celosía por tramos rojos y blancos que se ensancha hacia la base.
  for (let depth = 12; depth < length; depth += 10) {
    const half = halfWidth.radio(depth);
    const height = Math.min(10, length - depth);
    const color = ((depth - 12) / 10) % 2 ? COLORS.white : COLORS.red;
    put(CENTER - half - 1, depth, half * 2 + 2, 2, COLORS.black);
    put(CENTER - half, depth, half * 2, 1, color);
    for (let i = 0; i < height; i++) {
      const cross = Math.round(-half + (i / 9) * (half * 2 - 1));
      put(CENTER + cross, depth + i, 1, 1, color);
      put(CENTER - 1 - cross, depth + i, 1, 1, color);
    }
    put(CENTER - half - 1, depth, 3, height, COLORS.black);
    put(CENTER + half - 2, depth, 3, height, COLORS.black);
    put(CENTER - half, depth, 2, height, color);
    put(CENTER + half - 2, depth, 2, height, color);
  }
  put(CENTER - 2, 0, 4, 4, COLORS.black);
}

function drawTree(put: Put, length: number) {
  put(CENTER - 4, 30, 8, Math.max(0, length - 30), COLORS.black);
  put(CENTER - 3, 30, 6, Math.max(0, length - 30), COLORS.brown);
  for (let depth = 40; depth < length; depth += 9) put(CENTER - 2, depth, 2, 4, COLORS.orange);

  const canopy = Math.min(37, length);
  for (let depth = 0; depth < canopy; depth++) {
    const half = halfWidth.tree(depth);
    put(CENTER - half, depth, half * 2, 1, COLORS.black);
    if (depth > 0 && depth < 36) put(CENTER - half + 1, depth, half * 2 - 2, 1, depth > 26 ? COLORS.leafDark : COLORS.leaf);
  }
  for (const [x, depth] of [[9, 3], [5, 9], [14, 8], [8, 16], [18, 14], [4, 21], [13, 22]]) {
    if (depth < canopy) put(x, depth, 4, 2, COLORS.leafLight);
  }
  for (const [x, depth] of [[17, 5], [10, 12], [21, 19], [16, 26], [6, 27]]) {
    if (depth < canopy) put(x, depth, 4, 2, COLORS.leafDark);
  }
}

const drawings: Record<Kind, (put: Put, length: number) => void> = {
  building: drawBuilding,
  radio: drawRadio,
  tree: drawTree,
  shanghai: drawShanghai,
  jinmao: drawJinMao,
  jpmorgan: drawJpMorgan,
  burj: drawBurj,
  petronas: drawPetronas,
  ceiba: (put, length) => drawJungleTree("ceiba", put, length),
  mahogany: (put, length) => drawJungleTree("mahogany", put, length),
  banyan: (put, length) => drawJungleTree("banyan", put, length),
  palm: (put, length) => drawJungleTree("palm", put, length),
  bamboo: (put, length) => drawJungleTree("bamboo", put, length),
};

/** Más largo que cualquier obstáculo; al pintar se recorta. */
const SPRITE_LENGTH = 300;
const cache = new Map<string, HTMLCanvasElement>();

/** Cada obstáculo se dibuja una sola vez por sentido y luego se copia, para ir fluido en móviles. */
function sprite(kind: Kind, direction: 1 | -1) {
  const key = `${kind}${direction}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = SPRITE_LENGTH;
  const ctx = canvas.getContext("2d")!;
  drawings[kind]((x, row, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, direction === 1 ? row : SPRITE_LENGTH - row - height, width, height);
  }, SPRITE_LENGTH);
  cache.set(key, canvas);
  return canvas;
}

/** `tip`: altura de la punta. `direction`: 1 crece hacia abajo, -1 cuelga desde arriba. */
export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  kind: Kind,
  x: number,
  tip: number,
  length: number,
  direction: 1 | -1,
  frame: number,
) {
  const source = direction === 1 ? 0 : SPRITE_LENGTH - length;
  const top = direction === 1 ? tip : tip - length;
  ctx.drawImage(sprite(kind, direction), 0, source, WIDTH, length, x, top, WIDTH, length);
  if (kind === "radio") {
    ctx.fillStyle = Math.floor(frame / 6) % 2 ? COLORS.white : COLORS.red;
    ctx.fillRect(x + CENTER - 1, direction === 1 ? tip + 1 : tip - 3, 2, 2);
  }
}
