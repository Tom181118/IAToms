/** Silueta de cada obstáculo. La comparten el choque y el dibujo, para que coincidan. */
export const TOWER_WIDTH = 56;

export const KINDS = [
  "building",
  "radio",
  "tree",
  "shanghai",
  "jinmao",
  "jpmorgan",
  "burj",
  "petronas",
] as const;
export type Kind = (typeof KINDS)[number];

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
};

/** Igual que `halfWidth`, en unidades del motor (1 píxel = 2 unidades). */
export const halfWidthAt = (kind: Kind, depth: number) => halfWidth[kind](Math.floor(depth / 2)) * 2;
