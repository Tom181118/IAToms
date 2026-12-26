import styles from "./brand.module.css";
import { HelicopterSvg } from "./helicopter-svg";

const NAME = "Helicóptero";

/** Sol a rayas: un círculo cortado por franjas cada vez más gruesas. */
const SUN = Array.from({ length: 36 }, (_, row) => {
  const half = Math.round(Math.sqrt(18.4 ** 2 - (row - 17.5) ** 2));
  const color = row < 8 ? "#fcf080" : row < 16 ? "#f8b800" : row < 25 ? "#f87858" : "#c04898";
  return { row, half, color };
}).filter(({ row }) => ![19, 24, 25, 29, 30, 31].includes(row));

export function Logo() {
  return (
    <h1 className={styles.logo}>
      <svg viewBox="-40 -20 80 38" aria-hidden="true" shapeRendering="crispEdges" className={styles.emblem}>
        {SUN.map(({ row, half, color }) => (
          <rect key={row} x={-half} y={row - 20} width={half * 2} height={1} fill={color} />
        ))}
        {/* Estelas de velocidad. */}
        <path fill="#fcfcfc" d="M-39 -5h13v1h-13zM-34 0h9v1h-9zM-38 5h16v1h-16z" />
        <g className={styles.hover}>
          <HelicopterSvg />
        </g>
      </svg>
      <span className={styles.name} data-name={NAME}>{NAME}</span>
    </h1>
  );
}
