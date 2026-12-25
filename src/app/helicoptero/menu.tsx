import { type ComponentProps, useEffect, useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { CoinIcon } from "./coin-icon";
import type { Garage } from "./shop";
import { drawVehicle, type Vehicle, vehicles } from "./vehicles";

export function PixelButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      // El toque es para el botón, no para volar.
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "min-h-11 border-4 border-white bg-black px-3 text-xs hover:bg-[#4428bc] focus-visible:bg-[#4428bc] focus-visible:outline-none disabled:border-[#7c7c8c] disabled:bg-black disabled:text-[#bcbcbc]",
        className,
      )}
      {...props}
    />
  );
}

export function MenuScreen({ onPlay, onShop, onLevels }: { onPlay: () => void; onShop: () => void; onLevels: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between px-6 pt-[37%] pb-[16%]">
      <h2 className="text-lg text-[#f8b800]">Helicóptero</h2>
      <nav className="grid gap-3" aria-label="Menú del juego">
        <PixelButton onClick={onPlay}>Inicio</PixelButton>
        <PixelButton onClick={onShop}>Tienda</PixelButton>
        <PixelButton onClick={onLevels}>Niveles</PixelButton>
      </nav>
    </div>
  );
}

function ShipIcon({ ship }: { ship: Vehicle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 44, 22);
    drawVehicle(ctx, ship, 24, 11, 0, 0, false);
  }, [ship]);
  return <canvas ref={ref} width={44} height={22} className="w-16 shrink-0 [image-rendering:pixelated]" aria-hidden="true" />;
}

export function ShopScreen({ garage, onChoose, onBack }: { garage: Garage; onChoose: (ship: Vehicle) => void; onBack: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col gap-2 bg-black/75 px-2 pt-16 pb-2">
      <h2 className="text-sm">Tienda</h2>
      <ul className="grid min-h-0 flex-1 touch-pan-y content-start gap-1.5 overflow-y-auto">
        {vehicles.map((ship) => {
          const owned = garage.owned.includes(ship);
          const selected = garage.selected === ship;
          return (
            <li key={ship.id}>
              <PixelButton
                aria-pressed={selected}
                disabled={!owned && garage.coins < ship.price}
                onClick={() => onChoose(ship)}
                className={cn("flex w-full items-center gap-2 border-2 px-1 text-left", selected && "border-[#f8b800]")}
              >
                <ShipIcon ship={ship} />
                <span className="grid gap-1.5 text-[10px]">
                  <span>{ship.name}</span>
                  {owned ? (
                    <span className={cn("text-[8px]", selected && "text-[#f8b800]")}>{selected ? "En uso" : "Usar"}</span>
                  ) : (
                    <span className="flex items-center gap-1 text-[8px]">
                      <CoinIcon /> {ship.price}
                    </span>
                  )}
                </span>
              </PixelButton>
            </li>
          );
        })}
      </ul>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </div>
  );
}

export function LevelsScreen({ onPlay, onBack }: { onPlay: () => void; onBack: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col gap-3 bg-black/75 px-4 pt-16 pb-2">
      <h2 className="text-sm">Niveles</h2>
      <div className="grid flex-1 content-start gap-3">
        <PixelButton onClick={onPlay}>1. Ciudad</PixelButton>
        <p className="mt-2 text-[10px] leading-5">Más niveles próximamente</p>
      </div>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </div>
  );
}
