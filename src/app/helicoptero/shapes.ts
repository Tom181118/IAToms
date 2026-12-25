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
/** Árboles gigantes del nivel Bosque. */
export const FOREST_KINDS = ["sequoia", "pine", "oak", "birch", "baobab"] as const;
export type ForestKind = (typeof FOREST_KINDS)[number];
export type Kind = (typeof CITY_KINDS)[number] | ForestKind;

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
  // Copa estrecha y alta sobre un tronco enorme.
  sequoia: (row) => {
    if (row < 72) return Math.min(12, 3 + steps(row, 0, 8)) + (row % 8 > 4 ? 2 : 0);
    return Math.min(12, 8 + steps(row, 72, 30));
  },
  // Faldas de ramas, cada una más ancha.
  pine: (row) => (row < 96 ? Math.min(9, 2 + steps(row, 0, 16) * 2) + Math.floor(((row % 16) * 6) / 16) : 5),
  oak: (row) => {
    if (row < 9) return row < 2 ? 6 : row < 5 ? 10 : 12;
    // Bordes con bultos, como una copa frondosa.
    if (row < 44) return [14, 14, 14, 13, 12, 12, 13, 14][row % 8];
    if (row < 52) return row < 48 ? 11 : 8;
    return Math.min(9, 6 + steps(row, 52, 45));
  },
  birch: (row) => {
    if (row < 10) return row < 2 ? 3 : row < 5 ? 6 : 8;
    if (row < 44) return [10, 11, 11, 10, 9, 9][row % 6];
    return row < 50 ? 8 : row < 56 ? 5 : 4;
  },
  // Copa plana y tronco en forma de botella.
  baobab: (row) => {
    if (row < 20) return row < 2 ? 8 : row < 5 ? 12 : row < 16 ? 14 : 11;
    return Math.min(12, 7 + steps(row, 20, 8));
  },
};

/** Igual que `halfWidth`, en unidades del motor (1 píxel = 2 unidades). */
export const halfWidthAt = (kind: Kind, depth: number) => halfWidth[kind](Math.floor(depth / 2)) * 2;
