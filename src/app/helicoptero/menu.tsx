import { Lock } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { CoinIcon } from "./coin-icon";
import { goalOf, type Level, levels, readCompleted } from "./levels";
import { Logo } from "./logo";
import { PowerIcon } from "./power-icon";
import { type PowerUp, powerUps } from "./powerups";
import type { Garage } from "./shop";
import { drawVehicle, type Vehicle } from "./vehicles";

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

export function MenuScreen({
  onPlay,
  onShop,
  onLevels,
  onRanking,
  extra,
}: {
  onPlay: () => void;
  onShop: () => void;
  onLevels: () => void;
  onRanking: () => void;
  /** Instalar o pantalla completa, según lo que permita el navegador. */
  extra: { label: string; onClick: () => void } | null;
}) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between px-6 pt-14 pb-3">
      <Logo />
      <nav className="grid gap-1.5" aria-label="Menú del juego">
        <PixelButton onClick={onPlay}>Inicio</PixelButton>
        <PixelButton onClick={onShop}>Tienda</PixelButton>
        <PixelButton onClick={onLevels}>Niveles</PixelButton>
        <div className={cn("grid gap-1.5", extra && "grid-cols-2")}>
          <PixelButton className="px-1 text-[10px]" onClick={onRanking}>Ranking</PixelButton>
          {extra && <PixelButton className="px-1 text-[10px]" onClick={extra.onClick}>{extra.label}</PixelButton>}
        </div>
      </nav>
    </div>
  );
}

/** Oscurece también las franjas de la muesca y del borde de abajo. */
const DIMMED = "absolute inset-0 isolate flex flex-col gap-3 px-4 pt-16 pb-2 before:absolute before:-inset-24 before:-z-10 before:bg-black/75";

export function RankingScreen({ score, onBack }: { score: number | null; onBack: () => void }) {
  return (
    <div className={DIMMED}>
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto text-left text-[10px] leading-5 [--color-accent:#f8b800] [--color-bg:#000] [--color-line:#fff] [--color-muted:#bcbcbc] [--color-panel:#000] [&_*]:rounded-none [&_h2]:text-center [&_h2]:text-sm [&_input]:min-w-0 [&_input]:text-base"
      >
        <Leaderboard game="helicoptero" score={score} />
      </div>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </div>
  );
}

function ShipIcon({ ship }: { ship: Vehicle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Las naves grandes necesitan más lienzo; en pantalla todas ocupan lo mismo.
  const width = Math.max(44, ship.rows.reduce((max, row) => Math.max(max, row.length), 0) + 4);
  const height = Math.round(width / 2);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    drawVehicle(ctx, ship, ship.hitbox ? ship.center.x + 2 : 24, Math.round(height / 2), 0, 0, false);
  }, [ship, width, height]);
  return <canvas ref={ref} width={width} height={height} className="w-16 shrink-0 [image-rendering:pixelated]" aria-hidden="true" />;
}

function Price({ coins }: { coins: number }) {
  return (
    <span className="flex items-center gap-1 text-[8px]">
      <CoinIcon /> {coins}
    </span>
  );
}

const ROW = "flex w-full items-center gap-2 border-2 px-1 text-left";

export function ShopScreen({
  garage,
  level,
  onChooseShip,
  onBuyPowerUp,
  onBack,
}: {
  garage: Garage;
  level: Level;
  onChooseShip: (ship: Vehicle) => void;
  onBuyPowerUp: (powerUp: PowerUp) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<"ships" | "powers">("ships");
  return (
    <div className="absolute inset-0 flex flex-col gap-2 px-2 pt-16 pb-2">
      <h2 className="absolute inset-x-0 top-4 grid gap-1.5 text-sm">
        Hangar <span className="text-[8px]">{level.name}</span>
      </h2>
      <div className="grid shrink-0 grid-cols-2 gap-1.5">
        {(["ships", "powers"] as const).map((id) => (
          <PixelButton
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={cn("border-2 px-0 text-[10px]", tab === id && "border-[#f8b800] text-[#f8b800]")}
          >
            {id === "ships" ? "Naves" : "Power ups"}
          </PixelButton>
        ))}
      </div>
      <ul className="grid min-h-0 flex-1 touch-pan-y content-start gap-1.5 overflow-y-auto">
        {tab === "ships" &&
          level.fleet.map((ship) => {
            const owned = garage.owned.includes(ship);
            const selected = garage.selected === ship;
            return (
              <li key={ship.id}>
                <PixelButton
                  aria-pressed={selected}
                  disabled={!owned && garage.coins < ship.price}
                  onClick={() => onChooseShip(ship)}
                  className={cn(ROW, selected && "border-[#f8b800]")}
                >
                  <ShipIcon ship={ship} />
                  <span className="grid gap-1.5 text-[10px]">
                    <span>{ship.name}</span>
                    {owned ? (
                      <span className={cn("text-[8px]", selected && "text-[#f8b800]")}>{selected ? "En uso" : "Usar"}</span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Price coins={ship.price} />
                        <span className="text-[8px] text-[#58f8d8]">1 partida</span>
                      </span>
                    )}
                  </span>
                </PixelButton>
              </li>
            );
          })}
        {tab === "powers" &&
          powerUps.map((powerUp) => (
            <li key={powerUp.id}>
              <PixelButton
                disabled={garage.coins < powerUp.price}
                onClick={() => onBuyPowerUp(powerUp)}
                className={cn(ROW, "py-2 pl-2")}
              >
                <PowerIcon id={powerUp.id} className="size-8 shrink-0" />
                <span className="grid flex-1 gap-1.5 text-[10px]">
                  <span>{powerUp.name}</span>
                  <span className="text-[8px]">{powerUp.detail}</span>
                  <span className="flex items-center justify-between">
                    <Price coins={powerUp.price} />
                    <span className="text-[8px] text-[#58f8d8]">Tienes {garage.stock[powerUp.id]}</span>
                  </span>
                </span>
              </PixelButton>
            </li>
          ))}
      </ul>
      <PixelButton className="shrink-0" onClick={onBack}>
        Volver
      </PixelButton>
    </div>
  );
}

export function LevelsScreen({
  current,
  onPlay,
  onBack,
}: {
  current: Level;
  onPlay: (level: Level) => void;
  onBack: () => void;
}) {
  return (
    <div className={DIMMED}>
      <h2 className="text-sm">Niveles</h2>
      <div className="grid flex-1 content-start gap-3">
        {levels.map((level, i) => {
          const { requires } = level;
          const done = requires ? readCompleted(localStorage, requires.level) : 0;
          const locked = requires !== undefined && done < requires.times;
          return (
            <div key={level.id} className="grid gap-2">
              <PixelButton
                aria-pressed={level === current}
                disabled={locked}
                aria-describedby={locked ? `requisito-${level.id}` : undefined}
                onClick={() => onPlay(level)}
                className={cn("flex items-center justify-center gap-2", level === current && "border-[#f8b800] text-[#f8b800]")}
              >
                {locked && <Lock size={14} aria-label="Bloqueado" />}
                {i + 1}. {level.name}
              </PixelButton>
              {locked && (
                <p id={`requisito-${level.id}`} className="text-[10px] leading-5">
                  Completa {requires.level.name} {requires.times} veces{" "}
                  <span className="text-[#f8b800]">{done}/{requires.times}</span>
                  <br />
                  <span className="text-[8px] text-[#58f8d8]">Se completa al llegar a {goalOf(requires.level)} puntos</span>
                </p>
              )}
            </div>
          );
        })}
        <p className="mt-2 text-[10px] leading-5">Más niveles próximamente</p>
      </div>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </div>
  );
}
