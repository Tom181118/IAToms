import { useEffect, useState } from "react";
import styles from "./brand.module.css";
import { HelicopterSvg } from "./helicopter-svg";

/** Portada de carga: el helicóptero espera a que se llene la barra y sale volando. */
export function Splash() {
  const [stage, setStage] = useState<"shown" | "leaving" | "gone">("shown");
  useEffect(() => {
    const leave = setTimeout(() => setStage("leaving"), 1900);
    const remove = setTimeout(() => setStage("gone"), 2200);
    return () => {
      clearTimeout(leave);
      clearTimeout(remove);
    };
  }, []);
  if (stage === "gone") return null;
  return (
    <div
      role="progressbar"
      aria-label="Cargando Helicóptero"
      // Los toques durante la carga no llegan al juego.
      onPointerDown={(event) => event.stopPropagation()}
      className={`${styles.splash} ${stage === "leaving" ? styles.leaving : ""}`}
    >
      <div className={styles.stars} />
      <div className={styles.flight}>
        <svg viewBox="-24 -12 44 24" aria-hidden="true" className={styles.hover}>
          <HelicopterSvg />
        </svg>
      </div>
      <div className={styles.bar}>
        <div className={styles.fill} />
      </div>
      <p>Cargando</p>
      <svg viewBox="0 0 120 30" preserveAspectRatio="xMidYMax slice" aria-hidden="true" shapeRendering="crispEdges" className={styles.city}>
        <path fill="#06061c" d="M0 30V14h9v-5h8v9h7V6h3V2h2v4h3v12h8v-7h10v9h6V4h9v13h7v-6h8v11h7V8h9v8h6v-5h8v7h10v12z" />
        <path fill="#f8b800" d="M3 17h1v2H3zM12 12h1v2h-1zM14 17h1v2h-1zM27 10h1v2h-1zM29 15h1v2h-1zM43 14h1v2h-1zM47 19h1v2h-1zM60 8h1v2h-1zM62 14h1v2h-1zM76 14h1v2h-1zM90 12h1v2h-1zM93 18h1v2h-1zM105 14h1v2h-1zM114 21h1v2h-1z" />
      </svg>
    </div>
  );
}
