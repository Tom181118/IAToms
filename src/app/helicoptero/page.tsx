import type { Metadata, Viewport } from "next";
import { Game } from "./game";

export const metadata: Metadata = {
  title: { absolute: "Helicóptero" },
  description: "Vuela entre rascacielos famosos y por una selva gigante",
  manifest: "/helicoptero/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Helicóptero", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#10105c", viewportFit: "cover" };

/** Sin `AppShell`: el juego ocupa toda la pantalla. */
export default function Page() {
  return <Game />;
}
