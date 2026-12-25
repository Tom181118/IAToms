import type { Put } from "./landmarks";
import { halfWidth, type JungleKind, TOWER_WIDTH } from "./shapes";
import { COLORS } from "./sprites";

const CENTER = TOWER_WIDTH / 4;

type Look = {
  leaf: string;
  light: string;
  dark: string;
  bark: string;
  barkLight: string;
  barkDark: string;
  /** Filas con hojas; el resto es tronco. */
  isCrown: (row: number) => boolean;
};

const looks: Record<JungleKind, Look> = {
  ceiba: {
    leaf: "#189020",
    light: "#60c840",
    dark: "#085020",
    bark: "#988870",
    barkLight: "#c8b898",
    barkDark: "#605040",
    isCrown: (row) => row < 28,
  },
  mahogany: {
    leaf: "#087848",
    light: "#30b868",
    dark: "#044030",
    bark: "#8c4428",
    barkLight: "#b86c40",
    barkDark: "#582414",
    isCrown: (row) => row < 18 || (row >= 25 && row < 47) || (row >= 54 && row < 70),
  },
  banyan: {
    leaf: "#488c10",
    light: "#90cc30",
    dark: "#285008",
    bark: "#785838",
    barkLight: "#a88458",
    barkDark: "#483018",
    isCrown: (row) => row < 40,
  },
  palm: {
    leaf: "#18a838",
    light: "#80e050",
    dark: "#086028",
    bark: "#b08850",
    barkLight: "#d8b478",
    barkDark: "#745028",
    isCrown: (row) => row < 22,
  },
  bamboo: {
    leaf: "#70b820",
    light: "#b8e850",
    dark: "#386810",
    bark: "#98b830",
    barkLight: "#d0e060",
    barkDark: "#587018",
    isCrown: () => false,
  },
};

/** Cañas sueltas con sus nudos y alguna hoja. */
function drawBamboo(put: Put, length: number, look: Look) {
  [5, 11, 17, 22].forEach((x, i) => {
    const top = [8, 0, 4, 12][i];
    put(x - 1, top, 5, length - top, COLORS.black);
    put(x, top + 1, 3, length - top, look.bark);
    put(x, top + 1, 1, length - top, look.barkLight);
    for (let row = top + 9 + i * 3; row < length; row += 15) {
      put(x - 1, row, 5, 2, COLORS.black);
      put(x, row, 3, 1, look.barkLight);
    }
  });
  for (let row = 10, i = 0; row < length; row += 13, i++) {
    const x = [2, 14, 7, 18][i % 4];
    put(x, row, 8, 4, COLORS.black);
    put(x + 1, row + 1, 6, 2, look.leaf);
    put(x + 1, row + 1, 3, 1, look.light);
  }
}

/** Troncos con raíces que cuelgan, separados por huecos oscuros. */
function drawRoots(put: Put, row: number, inner: number, look: Look) {
  for (let x = 0; x < inner * 2; x++) {
    const strand = (x + (Math.floor(row / 17) % 2)) % 5;
    const color = strand === 0 ? COLORS.black : strand === 1 ? look.barkLight : strand === 4 ? look.barkDark : look.bark;
    put(CENTER - inner + x, row, 1, 1, color);
  }
}

export function drawJungleTree(kind: JungleKind, put: Put, length: number) {
  const look = looks[kind];
  if (kind === "bamboo") {
    drawBamboo(put, length, look);
    return;
  }
  for (let row = 0; row < length; row++) {
    const half = halfWidth[kind](row);
    const isCrown = look.isCrown(row);
    // Borde negro también donde la silueta cambia de ancho de golpe.
    const inner = Math.min(half - 1, row > 0 ? halfWidth[kind](row - 1) : 0, halfWidth[kind](row + 1));
    put(CENTER - half, row, half * 2, 1, COLORS.black);
    if (inner <= 0) continue;
    const width = inner * 2;
    if (kind === "banyan" && !isCrown) {
      drawRoots(put, row, inner, look);
      continue;
    }
    const shade = Math.max(1, Math.floor(width / 4));
    put(CENTER - inner, row, width, 1, isCrown ? look.leaf : look.bark);
    put(CENTER + inner - shade, row, shade, 1, isCrown ? look.dark : look.barkDark);
    if (!isCrown) {
      put(CENTER - inner, row, 1, 1, look.barkLight);
      if (kind === "palm") {
        if (row % 5 === 0) put(CENTER - inner, row, width, 1, look.barkDark);
      } else {
        for (let x = 2; x < width - shade; x += 4) if ((row + x * 5) % 14 < 9) put(CENTER - inner + x, row, 1, 1, look.barkDark);
      }
      // Enredadera que da vueltas al tronco.
      const turn = (row % 26) / 26;
      if (kind !== "palm" && turn < 0.6) put(CENTER - inner + Math.floor((turn / 0.6) * (width - 3)), row, 3, 1, row % 4 < 2 ? look.light : look.leaf);
      continue;
    }
    if (kind === "palm") {
      // Hojas que se abren desde el centro hacia abajo.
      for (let x = 0; x < width; x++) {
        const reach = Math.abs(x - inner);
        const vein = (row * 2 - reach + 40) % 7;
        if (vein === 0) put(CENTER - inner + x, row, 1, 1, COLORS.black);
        else if (vein < 3) put(CENTER - inner + x, row, 1, 1, look.light);
      }
      continue;
    }
    // Hojas: racimos claros a la izquierda y oscuros a la derecha, sin orden aparente.
    const line = Math.floor(row / 3);
    if (row % 3 === 2) continue;
    for (let x = line % 2 ? 1 : 3; x < width - 4; x += 5) {
      const pick = ((line * 37 + x * 11) ^ (line * x)) % 8;
      if (pick < 3 && x < width * 0.6) put(CENTER - inner + x, row, 4, 1, look.light);
      else if (pick > 5) put(CENTER - inner + x, row, 4, 1, look.dark);
    }
  }
  // Lianas que cuelgan de la copa junto al tronco; no chocan.
  if (kind !== "ceiba") return;
  for (const [x, end] of [[3, 58], [6, 44], [22, 66], [25, 48]]) {
    for (let row = 26; row < Math.min(end, length); row++) put(x, row, 1, 1, row % 6 < 2 ? look.light : look.dark);
  }
}
