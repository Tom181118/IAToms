import type { Hitbox } from "./engine";
import { COLORS } from "./sprites";

const KEY: Record<string, string> = {
  T: COLORS.green,
  t: COLORS.teal,
  Y: COLORS.yellow,
  y: COLORS.bronze,
  D: COLORS.night,
  W: COLORS.white,
  G: COLORS.gray,
  S: COLORS.steel,
  L: COLORS.slate,
  K: COLORS.slateDark,
  R: COLORS.red,
  B: COLORS.glass,
  O: COLORS.olive,
  o: COLORS.oliveDark,
};

type Point = { x: number; y: number };

export type Vehicle = {
  id: string;
  name: string;
  /** Puntos con los que aparece. Los puntos marcan la velocidad del juego. */
  from: number;
  /** Monedas que cuesta en la tienda para empezar con ella. */
  price: number;
  /** Un carácter por píxel; el punto es transparente. Siempre mirando a la derecha. */
  rows: string[];
  /** Píxel del dibujo que cae en el centro de la zona de choque. */
  center: Point;
  /** Solo si no es la normal. */
  hitbox?: Hitbox;
  /** Piezas que se mueven, relativas al centro. */
  rotor?: Point;
  propellers?: (Point & { reach?: number })[];
  tailRotor?: Point;
  flame?: Point;
  debris: string[];
};

/** Naves del nivel Ciudad. */
export const vehicles: Vehicle[] = [
  {
    id: "helicoptero",
    name: "Helicóptero",
    from: 0,
    price: 0,
    center: { x: 18, y: 6 },
    rotor: { x: 0, y: -8 },
    tailRotor: { x: -18, y: -4 },
    debris: [COLORS.green, COLORS.teal],
    rows: [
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
    ],
  },
  {
    id: "autogyro",
    name: "Autogyro",
    from: 16,
    price: 8,
    center: { x: 19, y: 7 },
    rotor: { x: 0, y: -9 },
    propellers: [{ x: -8, y: -1 }],
    debris: [COLORS.yellow, COLORS.bronze],
    rows: [
      "...................G",
      "..................YYY",
      "..................YY",
      ".................YYYDDDD",
      "YY.............YYYYDDDDWDD",
      "YYY..Y........YYYYDDYDDDWDD",
      "YYY..YY......YYYYYDDDYDDDDDY",
      "yYYYYYY......YYYYYDDDDYYYYYYY",
      "..yyyyGGGGGGGyYYYYYDDDYYYYYYWY",
      ".............yyYYYYYYYYYYYYYy",
      "...............yyyyyyyyyyyyy",
      "..............YYYY......YYYY",
      "...............SS........SS",
    ],
  },
  {
    id: "cessna",
    name: "Cessna",
    from: 40,
    price: 19,
    center: { x: 18, y: 6 },
    propellers: [{ x: 11, y: 1 }],
    debris: [COLORS.white, COLORS.red],
    rows: [
      "WW",
      "WWW",
      "WRWW.......GGGGGGGGGGGGGG",
      "WWRWW.....WWWWWWWWWWWWWWWW",
      ".WWRWW.......DDWDDDWDDD",
      ".WWWWWWWWWWWWDDWDDDWDDWD",
      "GGGGGWWWWWWWWWWGWWWWWWWWWWWWW",
      "..WWRRRRRRRRRRRRGRRRRRRRRRRWW",
      "....GWWWWWWWWWWWWWWWWWRRRRWW",
      ".........GGGGGGGGGGGGGGGGGG",
      "..............S.........S",
      ".............WWW.......WWW",
      ".............SSS.......SSS",
    ],
  },
  {
    id: "jet",
    name: "Jet privado",
    from: 70,
    price: 38,
    center: { x: 18, y: 6 },
    debris: [COLORS.white, COLORS.steel],
    rows: [
      "GGGGGGG",
      "..SSS",
      "..WSSS",
      "...WSSS.....SSSSSSSSSSSSS",
      "...WWGGGGGGSSSSSSSSSSSSSDDS",
      "....WWWWWWDSWWWWWWWWWWWSSDDSS",
      "....GGGGGGDWDWWDWWDWWDWWWSSSSSS",
      "......WWWWDDDDDDDDDDDDDDDDDSSS",
      "........WWWWWWWWWWWWWWWWWWWW",
      "..........GGGWWWWWWGGGGGG",
      ".......GGWWWWWWW",
      ".....GWWWWW",
      "....WW",
    ],
  },
  {
    id: "f22",
    name: "F-22",
    from: 110,
    price: 75,
    center: { x: 18, y: 6 },
    flame: { x: -18, y: 0 },
    debris: [COLORS.steel, COLORS.slate],
    rows: [
      "...SSSSS",
      "...SLLLSS",
      "....SLLLSS........DDDD",
      "....SLLLLSS.....DDDDWWDD",
      "..SSSLLLLLSSSSSSDDDDDDWDSS",
      "KKSSSSSSSSSSSSSSSSSSSSSSSSSSSS",
      "KKLLLLLLLLLLLLLLLKKSSSSSSSSSSSSS",
      "KKGGGGGGGGGGGGGGGGKKLLLLLLLLL",
      "..KKKGGGGGGGGGGGGGKKKKKKK",
      ".....KKKKKKKKKKKKK",
    ],
  },
];

export const vehicleAt = (fleet: Vehicle[], score: number) =>
  fleet.findLast((vehicle) => score >= vehicle.from) ?? fleet[0];

/** Nave que toca con ese puntaje si se empezó con `start`: nunca se cambia a una peor. */
export function shipFor(fleet: Vehicle[], score: number, start: Vehicle) {
  const earned = vehicleAt(fleet, score);
  return earned.from > start.from ? earned : start;
}

type Pixel = Point & { color: string };
const cache = new Map<Vehicle, Pixel[]>();

/** Píxeles del dibujo, relativos a su centro. */
export function pixelsOf(vehicle: Vehicle) {
  let pixels = cache.get(vehicle);
  if (!pixels) {
    pixels = vehicle.rows.flatMap((row, y) =>
      [...row].flatMap((char, x) =>
        char === "." ? [] : [{ x: x - vehicle.center.x, y: y - vehicle.center.y, color: KEY[char] }],
      ),
    );
    cache.set(vehicle, pixels);
  }
  return pixels;
}

/**
 * `tilt`: -1 sube, 0 recto, 1 cae. Sin rotar: se desplazan columnas enteras, como en los sprites de antes.
 * `glow`: silueta blanca, para el momento en que cambia de nave.
 */
export function drawVehicle(
  ctx: CanvasRenderingContext2D,
  vehicle: Vehicle,
  x: number,
  y: number,
  tilt: -1 | 0 | 1,
  frame: number,
  glow: boolean,
) {
  const shift = (px: number) => Math.round((px / 9) * tilt);
  const body = pixelsOf(vehicle);

  ctx.fillStyle = COLORS.black;
  for (const p of body) ctx.fillRect(x + p.x - 1, y + p.y + shift(p.x) - 1, 3, 3);
  for (const p of body) {
    ctx.fillStyle = glow ? COLORS.white : p.color;
    ctx.fillRect(x + p.x, y + p.y + shift(p.x), 1, 1);
  }

  // Piezas móviles en dos fotogramas.
  const odd = frame % 2 === 1;
  ctx.fillStyle = COLORS.white;
  if (vehicle.rotor) {
    const blade = odd ? 15 : 6;
    for (let px = -blade; px <= blade; px++) {
      ctx.fillRect(x + vehicle.rotor.x + px, y + vehicle.rotor.y + shift(px), 1, 1);
    }
  }
  if (vehicle.tailRotor) {
    const tx = x + vehicle.tailRotor.x;
    const ty = y + vehicle.tailRotor.y + shift(vehicle.tailRotor.x);
    if (odd) ctx.fillRect(tx - 3, ty, 7, 1);
    else ctx.fillRect(tx, ty - 3, 1, 7);
  }
  for (const propeller of vehicle.propellers ?? []) {
    const reach = odd ? (propeller.reach ?? 5) : 2;
    ctx.fillRect(x + propeller.x, y + propeller.y + shift(propeller.x) - reach, 1, reach * 2 + 1);
  }
  if (vehicle.flame) {
    const fx = x + vehicle.flame.x;
    const fy = y + vehicle.flame.y + shift(vehicle.flame.x);
    const length = odd ? 9 : 6;
    ctx.fillStyle = COLORS.orange;
    ctx.fillRect(fx - length, fy, length, 1);
    ctx.fillRect(fx - length + 3, fy - 1, length - 3, 3);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(fx - 4, fy, 4, 1);
  }
}
