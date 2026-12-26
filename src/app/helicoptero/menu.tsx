import { Lock } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { CoinIcon } from "./coin-icon";
import { goalOf, isUnlocked, type Level, levels, readCompleted } from "./levels";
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
  level,
  onPlay,
  onShop,
  onLevels,
  onRanking,
  extra,
}: {
  level: Level;
  onPlay: () => void;
  onShop: () => void;
  onLevels: () => void;
  onRanking: () => void;
  /** Instalar o pantalla completa, según lo que permita el navegador. */
  extra: { label: string; onClick: () => void } | null;
}) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between px-6 pt-14 pb-3">
      <div className="grid gap-2">
        <Logo />
        <p className="text-[10px]">Nivel: <span className="text-[#58f8d8]">{level.name}</span></p>
      </div>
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
export const DIMMED = "absolute inset-0 isolate flex flex-col gap-3 px-4 pt-16 pb-2 before:absolute before:-inset-24 before:-z-10 before:bg-black/75";

export function RankingScreen({ level, name, onName, onBack }: { level: Level; name: string; onName: () => void; onBack: () => void }) {
  const [shown, setShown] = useState(level);
  return (
    <div className={DIMMED}>
      <div className="grid shrink-0 grid-cols-2 gap-1.5">
        {levels.map((other) => (
          <PixelButton
            key={other.id}
            aria-pressed={other === shown}
            onClick={() => setShown(other)}
            className={cn("border-2 px-0 text-[10px]", other === shown && "border-[#f8b800] text-[#f8b800]")}
          >
            {other.name}
          </PixelButton>
        ))}
      </div>
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto text-left text-[10px] leading-5 [--color-accent:#f8b800] [--color-bg:#000] [--color-line:#fff] [--color-muted:#bcbcbc] [--color-panel:#000] [&_[aria-current]]:[text-shadow:none] [&_*]:rounded-none [&_h2]:text-center [&_h2]:text-sm"
      >
        <Leaderboard key={shown.id} game={shown.ranking} score={null} me={name} />
      </div>
      {name && (
        <p className="shrink-0 text-[10px] leading-5 [overflow-wrap:anywhere]">
          Juegas como <span className="text-[#f8b800]">{name}</span>
        </p>
      )}
      <div className="grid shrink-0 grid-cols-2 gap-1.5">
        <PixelButton className="px-1 text-[10px]" onClick={onName}>{name ? "Cambiar" : "Mi nombre"}</PixelButton>
        <PixelButton className="px-1 text-[10px]" onClick={onBack}>Volver</PixelButton>
      </div>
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
  admin,
  garage,
  level,
  onChooseShip,
  onBuyPowerUp,
  onBack,
}: {
  /** En modo administrador los power ups no se acaban: no hay nada que comprar. */
  admin: boolean;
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
                disabled={admin || garage.coins < powerUp.price}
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
  admin,
  current,
  onChoose,
  onAdmin,
  onBack,
}: {
  admin: boolean;
  current: Level;
  onChoose: (level: Level) => void;
  onAdmin: () => void;
  onBack: () => void;
}) {
  return (
    <div className={DIMMED}>
      <h2 className="text-sm">Niveles</h2>
      <div className="grid flex-1 content-start gap-3">
        {levels.map((level, i) => {
          const { requires } = level;
          const done = requires ? readCompleted(localStorage, requires.level) : 0;
          const locked = requires !== undefined && !isUnlocked(localStorage, level);
          return (
            <div key={level.id} className="grid gap-2">
              <PixelButton
                aria-pressed={level === current}
                disabled={locked}
                aria-describedby={locked ? `requisito-${level.id}` : undefined}
                onClick={() => onChoose(level)}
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
      <PixelButton className={cn("shrink-0 border-2 text-[8px]", admin && "border-[#58f8d8] text-[#58f8d8]")} onClick={onAdmin}>
        {admin ? "Todo desbloqueado" : "Administrador"}
      </PixelButton>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </div>
  );
}
