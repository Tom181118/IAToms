import type { Put } from "./landmarks";
import { type ForestKind, halfWidth, TOWER_WIDTH } from "./shapes";
import { COLORS } from "./sprites";

const CENTER = TOWER_WIDTH / 4;

type Look = {
  /** Fila donde acaba la copa y sigue el tronco. */
  crown: number;
  leaf: string;
  light: string;
  dark: string;
  bark: string;
  barkLight: string;
  barkDark: string;
};

const looks: Record<ForestKind, Look> = {
  sequoia: {
    crown: 72,
    leaf: "#2c7c3c",
    light: "#58b050",
    dark: "#0c4828",
    bark: "#a04020",
    barkLight: "#d07040",
    barkDark: "#602010",
  },
  pine: {
    crown: 96,
    leaf: "#087858",
    light: "#30b080",
    dark: "#044038",
    bark: "#70442c",
    barkLight: "#a06840",
    barkDark: "#442414",
  },
  oak: {
    crown: 52,
    leaf: COLORS.leaf,
    light: COLORS.leafLight,
    dark: COLORS.leafDark,
    bark: "#70442c",
    barkLight: "#a06840",
    barkDark: "#442414",
  },
  birch: {
    crown: 56,
    leaf: "#a0b818",
    light: "#dce050",
    dark: "#587008",
    bark: "#e8e8e0",
    barkLight: COLORS.white,
    barkDark: "#383840",
  },
  baobab: {
    crown: 20,
    leaf: "#589818",
    light: "#98d038",
    dark: "#305808",
    bark: "#a87858",
    barkLight: "#d0a480",
    barkDark: "#704830",
  },
};

export function drawTallTree(kind: ForestKind, put: Put, length: number) {
  const look = looks[kind];
  for (let row = 0; row < length; row++) {
    const half = halfWidth[kind](row);
    const isCrown = row < look.crown;
    // Borde negro también donde la silueta se estrecha o se ensancha de golpe.
    const inner = Math.min(half - 1, row > 0 ? halfWidth[kind](row - 1) : 0, halfWidth[kind](row + 1));
    put(CENTER - half, row, half * 2, 1, COLORS.black);
    if (inner <= 0) continue;
    const width = inner * 2;
    put(CENTER - inner, row, width, 1, isCrown ? look.leaf : look.bark);
    const shade = Math.max(1, Math.floor(width / 4));
    put(CENTER + inner - shade, row, shade, 1, isCrown ? look.dark : look.barkDark);
    if (!isCrown) {
      put(CENTER - inner, row, 1, 1, look.barkLight);
      // Vetas de la corteza; en el abedul, sus marcas oscuras.
      if (kind === "birch") {
        if (row % 11 < 2) put(CENTER - inner + ((row * 3) % 3), row, 3, 1, look.barkDark);
      } else {
        for (let x = 2; x < width - shade; x += 4) if ((row + x * 5) % 14 < 9) put(CENTER - inner + x, row, 1, 1, look.barkDark);
      }
      continue;
    }
    // Hojas: racimos de 4 × 2 repartidos sin orden aparente, claros a la izquierda y oscuros a la derecha.
    const line = Math.floor(row / 3);
    if (row % 3 === 2) continue;
    for (let x = line % 2 ? 1 : 3; x < width - 4; x += 5) {
      const pick = ((line * 37 + x * 11) ^ (line * x)) % 8;
      if (pick < 3 && x < width * 0.6) put(CENTER - inner + x, row, 4, 1, look.light);
      else if (pick > 5) put(CENTER - inner + x, row, 4, 1, look.dark);
    }
  }
}
