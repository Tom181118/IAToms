/** Comidas dibujadas punto a punto: `pixel` da la capa en cada punto, con x e y entre -1 y 1. */
type Layer = "base" | "detail" | "fixed";
/** Colores de crudo a quemado. */
type Shades = readonly [string, string, string, string];

export type Food = {
  id: string;
  name: string;
  /** Más de 1 se cocina más rápido. */
  speed: number;
  /** Medio ancho y medio alto en píxeles. */
  size: readonly [number, number];
  base: Shades;
  detail: Shades;
  fixed: string;
  pixel: (x: number, y: number) => Layer | null;
};

const inside = (x: number, y: number, rx = 1, ry = 1) => (x / rx) ** 2 + (y / ry) ** 2 <= 1;

export const foods: readonly Food[] = [
  {
    id: "panqueque",
    name: "Panqueque",
    speed: 1,
    size: [27, 26],
    base: ["#fce0a8", "#f8c868", "#d88830", "#2c1810"],
    detail: ["#fcf0d0", "#f8d888", "#b86018", "#180c08"],
    fixed: "#f8b800",
    pixel: (x, y) => (!inside(x, y) ? null : inside(x, y, 0.78, 0.78) ? "detail" : "base"),
  },
  {
    id: "huevo",
    name: "Huevo",
    speed: 1.15,
    size: [30, 27],
    base: ["#d8e8f0", "#fcfcfc", "#f8e8c0", "#38241c"],
    detail: ["#fcc838", "#f8b800", "#f89810", "#50280c"],
    fixed: "#fcfcfc",
    pixel: (x, y) => {
      const angle = Math.atan2(y, x);
      const wobble = 0.89 + 0.06 * Math.sin(angle * 3 + 1) + 0.05 * Math.sin(angle * 4);
      if (!inside(x, y, wobble, wobble)) return null;
      return inside(x + 0.08, y, 0.36, 0.38) ? "detail" : "base";
    },
  },
  {
    id: "hamburguesa",
    name: "Hamburguesa",
    speed: 0.9,
    size: [25, 24],
    base: ["#f07878", "#c05840", "#884020", "#20100c"],
    detail: ["#fca8a0", "#a04028", "#582810", "#100804"],
    fixed: "#fcfcfc",
    pixel: (x, y) => (!inside(x, y) ? null : Math.abs(((x + y * 0.5 + 2) % 0.44) - 0.22) < 0.07 ? "detail" : "base"),
  },
  {
    id: "pescado",
    name: "Pescado",
    speed: 1.25,
    size: [36, 16],
    base: ["#88b8e8", "#b0b8c0", "#d89848", "#281c18"],
    detail: ["#5088c8", "#8c8c94", "#a86020", "#140c08"],
    fixed: "#0b0b14",
    pixel: (x, y) => {
      if (Math.abs(x + 0.62) < 0.05 && Math.abs(y + 0.15) < 0.14) return "fixed";
      if (x > 0.5) return Math.abs(y) < (x - 0.42) * 1.7 ? "detail" : null;
      if (!inside(x + 0.22, y, 0.78, 0.85)) return null;
      return x > -0.35 && Math.abs(((x + 2) % 0.24) - 0.12) < 0.04 ? "detail" : "base";
    },
  },
  {
    id: "bistec",
    name: "Bistec",
    speed: 0.8,
    size: [32, 23],
    base: ["#e04858", "#b84838", "#7c3818", "#1c100c"],
    detail: ["#fcd8d0", "#f8d8a8", "#d8a058", "#38241c"],
    fixed: "#fcfcfc",
    pixel: (x, y) => {
      const edge = 0.9 + 0.1 * Math.cos(Math.atan2(y, x) * 3);
      if (!inside(x, y, edge, edge)) return null;
      if (inside(x - 0.45, y, 0.14, 0.24)) return "fixed";
      return !inside(x, y, edge * 0.86, edge * 0.82) ? "detail" : "base";
    },
  },
];

/** Tono según la cocción. El dorado coincide con la zona buena de la barra. */
export function shade(shades: Shades, cooked: number) {
  if (cooked < 0.3) return shades[0];
  if (cooked < 0.55) return shades[1];
  return cooked <= 0.85 ? shades[2] : shades[3];
}
