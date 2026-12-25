import { halfWidth, type Kind } from "./shapes";
import { COLORS } from "./sprites";

/** Pinta un rectángulo a `row` píxeles de la punta. */
export type Put = (x: number, row: number, width: number, height: number, color: string) => void;

const CENTER = 14;

/** Recorre la silueta con borde negro y pide el color de cada píxel interior (`x` va de -inner a inner - 1). */
function fillShape(put: Put, kind: Kind, length: number, colorAt: (x: number, row: number, inner: number) => string) {
  const half = halfWidth[kind];
  for (let row = 0; row < length; row++) {
    const outer = half(row);
    if (outer === 1) {
      put(CENTER - 1, row, 2, 1, COLORS.gray);
      continue;
    }
    put(CENTER - outer, row, outer * 2, 1, COLORS.black);
    const inner = Math.min(outer, row === 0 ? 0 : half(row - 1), half(row + 1)) - 1;
    for (let x = -inner; x < inner; x++) put(CENTER + x, row, 1, 1, colorAt(x, row, inner));
  }
}

/** Torre de Shanghái: cristal azul con la arista que gira alrededor. */
export function drawShanghai(put: Put, length: number) {
  fillShape(put, "shanghai", length, (x, row, inner) => {
    if (row >= 8 && row < 12) return x % 3 === 0 ? COLORS.white : COLORS.glassDark;
    const edge = Math.round(inner * 0.8 * Math.sin(row / 26 + 0.6));
    if (x === edge || x === edge + 1) return COLORS.white;
    if (row % 18 === 0) return COLORS.glassDark;
    if (x < edge) return row % 3 === 0 ? COLORS.glass : COLORS.glassLight;
    return row % 3 === 0 ? COLORS.glassDark : COLORS.glass;
  });
}

/** Jin Mao: plateada, con aleros en cada tramo. */
export function drawJinMao(put: Put, length: number) {
  fillShape(put, "jinmao", length, (x, row, inner) => {
    const inTier = (row - 10) % 11;
    if (inTier >= 8) return inTier === 8 ? COLORS.white : COLORS.sand;
    if (x === -inner) return COLORS.white;
    if (x >= inner - 2) return COLORS.steel;
    return (x + 20) % 3 === 0 ? COLORS.slateDark : COLORS.gray;
  });
}

/** 270 Park Avenue: cristal oscuro, columnas de bronce y grandes diagonales. */
export function drawJpMorgan(put: Put, length: number) {
  fillShape(put, "jpmorgan", length, (x, row, inner) => {
    if (x < -inner + 2 || x >= inner - 2) return x === -inner ? COLORS.sand : COLORS.bronze;
    const wave = Math.abs((row % 48) - 24) / 24;
    const diagonal = Math.round(wave * (inner - 2));
    if (Math.abs(x + 0.5) >= diagonal - 0.5 && Math.abs(x + 0.5) <= diagonal + 1) return COLORS.bronze;
    if (row % 4 === 0) return COLORS.black;
    return x < 0 && (x + row) % 7 === 0 ? COLORS.glass : COLORS.glassDark;
  });
}

/** Burj Khalifa: columnas verticales azuladas y franjas técnicas. */
export function drawBurj(put: Put, length: number) {
  fillShape(put, "burj", length, (x, row, inner) => {
    if (row > 30 && row % 32 < 2) return COLORS.sand;
    if (x === -inner) return COLORS.white;
    if (x >= inner - 1) return COLORS.slateDark;
    if (x === -1 || x === 0) return COLORS.slateDark;
    return (x + 20) % 4 === 0 ? COLORS.slateDark : row % 4 === 0 ? COLORS.steel : COLORS.slate;
  });
}

/** Torres Petronas: gemelas de acero con aguja y puente a media altura. */
export function drawPetronas(put: Put, length: number) {
  const outer = halfWidth.petronas;
  const BRIDGE = 50;
  // Puente y sus dos tirantes, detrás de las torres.
  put(CENTER - 4, BRIDGE, 8, 5, COLORS.black);
  put(CENTER - 4, BRIDGE + 1, 8, 3, COLORS.white);
  for (let i = 0; i < 12; i++) {
    put(CENTER - 1 - Math.floor(i / 4), BRIDGE + 5 + i, 1, 1, COLORS.gray);
    put(CENTER + Math.floor(i / 4), BRIDGE + 5 + i, 1, 1, COLORS.gray);
  }
  for (const middle of [CENTER - 8, CENTER + 8]) {
    for (let row = 0; row < length; row++) {
      const half = outer(row) - 8;
      if (half === 1) {
        put(middle - 1, row, 2, 1, row === 5 || row === 6 ? COLORS.white : COLORS.gray);
        continue;
      }
      put(middle - half, row, half * 2, 1, COLORS.black);
      const inner = Math.min(half, outer(row - 1) - 8) - 1;
      if (inner <= 0) continue;
      put(middle - inner, row, inner * 2, 1, row % 3 === 0 ? COLORS.slateDark : COLORS.gray);
      if (row % 3 !== 0) put(middle - inner, row, 1, 1, COLORS.white);
      put(middle + inner - 1, row, 1, 1, COLORS.steel);
    }
  }
}
