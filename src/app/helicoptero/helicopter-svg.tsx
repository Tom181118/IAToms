import styles from "./brand.module.css";
import { COLORS } from "./sprites";
import { pixelsOf, vehicles } from "./vehicles";

const helicopter = vehicles[0];

/** Un trazo por color, para no llenar la página de cuadritos sueltos. */
const paths = new Map<string, string>();
for (const { x, y, color } of pixelsOf(helicopter)) paths.set(color, `${paths.get(color) ?? ""}M${x} ${y}h1v1h-1z`);
const outline = pixelsOf(helicopter).map(({ x, y }) => `M${x - 1} ${y - 1}h3v3h-3z`).join("");

/** Aspas en dos posiciones que se alternan, como en el juego. */
function Blades({ x, y, wide, tall }: { x: number; y: number; wide: number; tall: number }) {
  return (
    <>
      <rect className={styles.bladeA} x={x - wide} y={y} width={wide * 2 + 1} height={1} />
      <rect className={styles.bladeB} x={x - (tall ? 0 : 6)} y={y - tall} width={tall ? 1 : 13} height={tall * 2 + 1} />
    </>
  );
}

/** El helicóptero del juego en SVG: sale ya en el HTML, antes de que cargue nada. Centrado en 0,0. */
export function HelicopterSvg() {
  return (
    <g shapeRendering="crispEdges">
      <path d={outline} fill={COLORS.black} />
      {[...paths].map(([color, d]) => (
        <path key={color} d={d} fill={color} />
      ))}
      <g fill={COLORS.white}>
        {helicopter.rotor && <Blades {...helicopter.rotor} wide={15} tall={0} />}
        {helicopter.tailRotor && <Blades {...helicopter.tailRotor} wide={3} tall={3} />}
      </g>
    </g>
  );
}
