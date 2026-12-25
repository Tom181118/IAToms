import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Permite instalar el juego en el teléfono y abrirlo sin las barras del navegador. */
export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/helicoptero",
    name: "Helicóptero",
    short_name: "Helicóptero",
    start_url: "/helicoptero",
    scope: "/helicoptero",
    display: "fullscreen",
    orientation: "portrait",
    background_color: "#10105c",
    theme_color: "#10105c",
    icons: [{ src: "/helicoptero/icon.png", sizes: "512x512", type: "image/png" }],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } });
}
