import { useEffect, useState } from "react";
import styles from "./splash.module.css";

/** Silueta en una cuadrícula de 12 por 15, con contorno. */
const OUTLINE = "M4 0h4v1h1v1h1v2h1v3h1v5h-1v1h-1v1H9v1H3v-1H2v-1H1v-1H0V7h1V4h1V2h1V1h1z";
const SHELL = "M4 1h4v1h1v2h1v3h1v5h-1v1H9v1H3v-1H2v-1H1V7h1V4h1V2h1z";

function Shell({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 12 15" shapeRendering="crispEdges" className={className}>
      <path fill="#3a2030" d={OUTLINE} />
      <path fill="#fcf0d4" d={SHELL} />
      <path fill="#fcfcfc" d="M4 3h2v1H4zM3 4h2v3H3z" />
      <path fill="#e0c8a0" d="M9 8h2v4h-1v1H9v1H4v-1h4v-1h1z" />
    </svg>
  );
}

/** Portada de carga. Sale ya en el HTML, así que se ve antes de que cargue el juego. */
export function Splash() {
  const [stage, setStage] = useState<"shown" | "leaving" | "gone">("shown");
  useEffect(() => {
    const leave = setTimeout(() => setStage("leaving"), 1500);
    const remove = setTimeout(() => setStage("gone"), 1800);
    return () => {
      clearTimeout(leave);
      clearTimeout(remove);
    };
  }, []);
  if (stage === "gone") return null;
  return (
    <div role="progressbar" aria-label="Cook the Egg" className={`${styles.splash} ${stage === "leaving" ? styles.leaving : ""}`}>
      <div className={styles.egg}>
        <svg viewBox="0 0 6 6" shapeRendering="crispEdges" className={styles.yolk}>
          <path fill="#3a2030" d="M1 0h4v1h1v4H5v1H1V5H0V1h1z" />
          <path fill="#f8b800" d="M1 1h4v4H1z" />
          <path fill="#fff8e4" d="M2 1h1v1H2z" />
        </svg>
        <Shell className={styles.bottom} />
        <Shell className={styles.top} />
      </div>
    </div>
  );
}
