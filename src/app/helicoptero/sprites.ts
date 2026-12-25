/** Paleta limitada, al estilo de las consolas de 8 bits. */
export const COLORS = {
  black: "#0b0b14",
  white: "#fcfcfc",
  gray: "#bcbcbc",
  steel: "#7c7c8c",
  night: "#10105c",
  indigo: "#4428bc",
  purple: "#940084",
  orange: "#f87858",
  yellow: "#f8b800",
  red: "#d82800",
  brown: "#503000",
  teal: "#00b8a8",
  green: "#58f8d8",
  glass: "#0078f8",
  glassLight: "#a4e4fc",
  glassDark: "#003478",
  slate: "#8c9cc8",
  slateDark: "#4c5880",
  bronze: "#a86020",
  sand: "#e0b878",
  leaf: "#00a800",
  leafLight: "#58d854",
  leafDark: "#005800",
  brick: "#2c4c9c",
  brickLight: "#6888fc",
  brickDark: "#182c64",
} as const;

type Color = keyof typeof COLORS;

const KEY: Record<string, Color> = {
  T: "green",
  t: "teal",
  D: "night",
  W: "white",
  G: "gray",
  R: "red",
};

/** Un carácter por píxel; el punto es transparente. El centro del helicóptero es (18, 6). */
const HELICOPTER = [
  "..................G",
  "..............TTTTTTTTT",
  "RR..........TTTTTTTTDDDDD",
  "RRR........TTTTTTTTDDDWWDD",
  ".TTTTTTTTTTTTTTTTTTDDDDWDDD",
  ".tTTTTTTTTTTTRRRTTTDDDDDDDD",
  "..ttttttttTTTRRRTTTTDDDDDDTT",
  "..........tTTTTTTTTTTTTTTTTT",
  "...........tTTTTTTTTTTTTTTT",
  "............ttTTTTTTTTTTTt",
  "..............tttttttttt",
  "...............G.....G",
  "............GGGGGGGGGGGGG",
];
const CENTER = { x: 18, y: 6 };

const helicopter = HELICOPTER.flatMap((row, y) =>
  [...row].flatMap((char, x) => (char === "." ? [] : [{ x: x - CENTER.x, y: y - CENTER.y, color: COLORS[KEY[char]] }])),
);

/** `tilt`: -1 sube, 0 recto, 1 cae. Sin rotar: se desplazan columnas enteras, como en los sprites de antes. */
export function drawHelicopter(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: -1 | 0 | 1, frame: number) {
  const shift = (px: number) => Math.round((px / 9) * tilt);

  ctx.fillStyle = COLORS.black;
  for (const p of helicopter) ctx.fillRect(x + p.x - 1, y + p.y + shift(p.x) - 1, 3, 3);
  for (const p of helicopter) {
    ctx.fillStyle = p.color;
    ctx.fillRect(x + p.x, y + p.y + shift(p.x), 1, 1);
  }

  // Hélices en dos fotogramas.
  const blade = frame % 2 ? 15 : 6;
  ctx.fillStyle = COLORS.white;
  for (let px = -blade; px <= blade; px++) ctx.fillRect(x + px, y - 8 + shift(px), 1, 1);
  const tailY = y - 4 + shift(-18);
  if (frame % 2) ctx.fillRect(x - 21, tailY, 7, 1);
  else ctx.fillRect(x - 18, tailY - 3, 1, 7);
}
