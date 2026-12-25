/** Formas de hacer el huevo. `pixel` da la capa en cada punto, con x e y entre -1 y 1. */
type Layer = "base" | "detail" | "extra";
/** Crudo, cuajando, cocido, dorado y quemado. */
type Shades = readonly [string, string, string, string, string];
export const TONES = [0, 1, 2, 3, 4] as const;
type Shape = (x: number, y: number) => Layer | null;

export type Recipe = {
  id: "frito" | "revuelto" | "tortilla";
  name: string;
  /** Lo que se hace a media cocción. */
  action: string;
  fromLevel: number;
  /** Medio ancho y medio alto en una sartén grande. */
  size: readonly [number, number];
  colors: Record<Layer, Shades>;
  /** Forma antes y después de voltear, revolver o doblar. */
  shapes: readonly [Shape, Shape];
};

const inside = (x: number, y: number, r = 1) => x * x + y * y <= r * r;

const friedShape: Shape = (x, y) => {
  const angle = Math.atan2(y, x);
  const edge = 0.89 + 0.06 * Math.sin(angle * 3 + 1) + 0.05 * Math.sin(angle * 4);
  if (!inside(x, y, edge)) return null;
  if (inside(x + 0.16, y + 0.1, 0.08)) return "extra";
  return inside(x + 0.06, y, 0.37) ? "detail" : "base";
};

const beatenShape: Shape = (x, y) => {
  if (!inside(x, y, 0.95)) return null;
  // Remolinos del huevo batido
  return Math.abs(Math.sin(Math.hypot(x, y) * 7 + Math.atan2(y, x) * 2)) < 0.22 ? "extra" : "base";
};

/** Montoncitos sueltos: x, y, radio. */
const curds = [
  [-0.5, -0.45, 0.3], [0.05, -0.62, 0.28], [0.55, -0.4, 0.29], [-0.68, 0.08, 0.27], [-0.18, -0.08, 0.34],
  [0.36, 0.08, 0.32], [0.72, 0.18, 0.22], [-0.42, 0.52, 0.31], [0.12, 0.55, 0.32], [0.55, 0.58, 0.22],
] as const;

const scrambledShape: Shape = (x, y) => {
  // El último montoncito queda encima, y cada uno tiene su borde y su brillo.
  for (let i = curds.length - 1; i >= 0; i--) {
    const [cx, cy, r] = curds[i];
    if (!inside(x - cx, y - cy, r)) continue;
    if (inside(x - cx + r * 0.3, y - cy + r * 0.3, r * 0.3)) return "extra";
    return inside(x - cx + r * 0.12, y - cy + r * 0.12, r * 0.78) ? "base" : "detail";
  }
  return null;
};

const herb = (x: number, y: number) => Math.sin(x * 23 + 1) * Math.sin(y * 19 + 2) > 0.86;

const omeletteShape: Shape = (x, y) => (!inside(x, y, 0.97) ? null : herb(x, y) ? "extra" : inside(x, y, 0.84) ? "base" : "detail");

const foldedShape: Shape = (x, y) => {
  if (y > 0.42 || !inside(x, (y - 0.42) / 1.05)) return null;
  if (y > 0.26) return "detail";
  return herb(x, y) ? "extra" : "base";
};

export const recipes: readonly Recipe[] = [
  {
    id: "frito",
    name: "Huevo frito",
    action: "Voltear",
    fromLevel: 1,
    size: [31, 28],
    colors: {
      base: ["#7898a8", "#b0d0e0", "#fcfcfc", "#f0b860", "#38241c"],
      detail: ["#fcf090", "#fcd848", "#f8b800", "#e06800", "#50280c"],
      extra: ["#fcfcfc", "#fcfcfc", "#fcf0a8", "#fca840", "#6c3c18"],
    },
    shapes: [friedShape, friedShape],
  },
  {
    id: "revuelto",
    name: "Huevo revuelto",
    action: "Revolver",
    fromLevel: 3,
    size: [32, 30],
    colors: {
      base: ["#f8f4d0", "#fce870", "#f8b818", "#c86810", "#40280c"],
      detail: ["#e8e0a8", "#f0d040", "#d89008", "#984808", "#241408"],
      extra: ["#fcfcf0", "#fcf4b0", "#fcd860", "#e89030", "#6c4418"],
    },
    shapes: [beatenShape, scrambledShape],
  },
  {
    id: "tortilla",
    name: "Tortilla",
    action: "Doblar",
    fromLevel: 8,
    size: [33, 32],
    colors: {
      base: ["#f8ecc0", "#fcd468", "#f09828", "#b05410", "#381c10"],
      detail: ["#e0cc90", "#e8b840", "#d07810", "#803808", "#1c0c08"],
      extra: ["#58d854", "#38b838", "#00a800", "#007800", "#102808"],
    },
    shapes: [omeletteShape, foldedShape],
  },
];

/** Tono del huevo: índice de `Shades`. En la zona buena de la segunda parte queda dorado. */
export function toneOf(stage: 0 | 1, cooked: number, good: readonly [number, number]) {
  if (cooked > good[1]) return 4;
  if (stage === 1) return cooked < good[0] ? 2 : 3;
  if (cooked < good[0] / 2) return 0;
  return cooked < good[0] ? 1 : 2;
}
