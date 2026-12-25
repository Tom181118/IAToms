import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Permite instalar el juego en el teléfono y abrirlo sin las barras del navegador. */
export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/sarten",
    name: "Cook the Egg",
    short_name: "Cook the Egg",
    start_url: "/sarten",
    scope: "/sarten",
    display: "fullscreen",
    orientation: "portrait",
    background_color: "#8cd4f0",
    theme_color: "#8cd4f0",
    icons: [{ src: "/sarten/icon.png", sizes: "512x512", type: "image/png" }],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } });
}
