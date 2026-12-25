export type Platform = "ios" | "android" | "other";

/** Los iPad modernos se presentan como Mac, pero tienen pantalla táctil. */
export function platformOf({ userAgent, maxTouchPoints }: { userAgent: string; maxTouchPoints: number }): Platform {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return "ios";
  return /Android/.test(userAgent) ? "android" : "other";
}

/** Abierto desde el icono del teléfono, sin navegador. */
export const isInstalled = () =>
  window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches ||
  ("standalone" in navigator && navigator.standalone === true);

/** Aviso de instalación de Chrome; otros navegadores no lo tienen. */
export type InstallPrompt = Event & { prompt: () => Promise<unknown> };
