/** Silueta de cada obstáculo. La comparten el choque y el dibujo, para que coincidan. */
export const TOWER_WIDTH = 56;

export const CITY_KINDS = [
  "building",
  "radio",
  "tree",
  "shanghai",
  "jinmao",
  "jpmorgan",
  "burj",
  "petronas",
] as const;
/** Árboles gigantes del nivel Selva. */
export const JUNGLE_KINDS = ["ceiba", "mahogany", "banyan", "palm", "bamboo"] as const;
export type JungleKind = (typeof JUNGLE_KINDS)[number];
export type Kind = (typeof CITY_KINDS)[number] | JungleKind;

const steps = (row: number, from: number, every: number) => Math.floor(Math.max(0, row - from) / every);

/** Mitad del ancho, en píxeles de sprite, a `row` píxeles de la punta. Máximo 14. */
export const halfWidth: Record<Kind, (row: number) => number> = {
  building: () => 14,
  radio: (row) => (row < 12 ? 1 : Math.min(13, 3 + steps(row, 12, 10))),
  tree: (row) => {
    if (row < 3) return 7;
    if (row < 8) return 11;
    if (row < 32) return 14;
    return row < 37 ? 10 : 4;
  },
  // Remate redondeado y cuerpo que se ensancha despacio.
  shanghai: (row) => (row < 2 ? 5 : Math.min(13, 8 + steps(row, 0, 20))),
  // Aguja y pisos con alero, como una pagoda.
  jinmao: (row) => {
    if (row < 10) return 1;
    const tier = steps(row, 10, 11);
    return Math.min(12, 5 + tier) + ((row - 10) % 11 >= 9 ? 2 : 0);
  },
  // Losas escalonadas.
  jpmorgan: (row) => (row < 20 ? 6 : row < 44 ? 10 : 14),
  // Aguja larga y muchos escalones.
  burj: (row) => (row < 14 ? 1 : Math.min(14, 3 + steps(row, 14, 17) * 2)),
  // Dos torres: se mide hasta el borde exterior. Por el medio no cabe el helicóptero.
  petronas: (row) => (row < 9 ? 9 : row < 14 ? 10 : row < 22 ? 12 : 13),
  // Copa ancha como un paraguas y tronco que se ensancha hacia las raíces.
  ceiba: (row) => {
    if (row < 28) return row < 2 ? 7 : row < 5 ? 11 : row < 23 ? [14, 14, 13, 13, 14][row % 5] : 10;
    return Math.min(12, 5 + steps(row, 28, 14));
  },
  // Tres pisos de copas.
  mahogany: (row) => {
    if (row < 18) return row < 2 ? 5 : row < 5 ? 8 : row < 15 ? 11 : 8;
    if (row >= 25 && row < 47) return row < 28 || row > 43 ? 11 : 14;
    if (row >= 54 && row < 70) return row < 57 || row > 66 ? 9 : 12;
    return 5;
  },
  // Copa espesa y una cortina de raíces que cuelgan.
  banyan: (row) => {
    if (row < 40) return row < 2 ? 6 : row < 5 ? 10 : row < 36 ? [14, 14, 14, 13, 12, 13][row % 6] : 12;
    return 10;
  },
  palm: (row) => (row < 2 ? 4 : row < 4 ? 9 : row < 7 ? 13 : row < 14 ? 14 : row < 18 ? 12 : row < 22 ? 9 : 4),
  bamboo: (row) => (row < 4 ? 4 : row < 8 ? 8 : 12),
};

/** Igual que `halfWidth`, en unidades del motor (1 píxel = 2 unidades). */
export const halfWidthAt = (kind: Kind, depth: number) => halfWidth[kind](Math.floor(depth / 2)) * 2;
