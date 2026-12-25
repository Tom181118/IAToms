import type { Metadata, Viewport } from "next";
import { Game } from "./game";

export const metadata: Metadata = {
  title: { absolute: "Cook It" },
  description: "Cocina huevos en su punto bajo la mirada de Doña Clueca",
  manifest: "/sarten/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Cook It", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#8cd4f0", viewportFit: "cover" };

/** Sin `AppShell`: el juego ocupa toda la pantalla. */
export default function Page() {
  return <Game />;
}
