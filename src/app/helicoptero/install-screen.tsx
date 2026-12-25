import { Share } from "lucide-react";
import type { Platform } from "@/shared/install";
import { PixelButton } from "./menu";

/** Cómo poner el juego en el teléfono, para abrirlo sin la barra del navegador. */
export function InstallScreen({ platform, onInstall, onDone }: { platform: Platform; onInstall?: () => void; onDone: () => void }) {
  return (
    <div className="absolute inset-0 grid place-content-center px-4">
      <div className="grid gap-5 border-4 border-white bg-black px-4 py-6 text-[10px] leading-5">
        <h2 className="text-xs leading-6 text-[#f8b800]">Juega a pantalla completa</h2>
        <p>Pon el juego en tu pantalla de inicio y ábrelo desde su icono, sin la barra del navegador.</p>
        {onInstall ? (
          <PixelButton onClick={onInstall}>Instalar</PixelButton>
        ) : platform === "ios" ? (
          <p className="text-[#58f8d8]">
            Toca Compartir <Share size={16} aria-hidden="true" className="inline align-text-bottom" /> y luego «Agregar a inicio»
          </p>
        ) : (
          <p className="text-[#58f8d8]">Abre el menú ⋮ del navegador y toca «Instalar aplicación»</p>
        )}
        <PixelButton onClick={onDone}>{onInstall ? "Ahora no" : "Listo"}</PixelButton>
      </div>
    </div>
  );
}
