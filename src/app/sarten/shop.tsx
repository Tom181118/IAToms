import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { CoinIcon } from "./coin-icon";
import { type Cookware, cookwares } from "./cookware";
import { drawCookware, drawPowerIcon } from "./draw";
import { type Power, type PowerId, powers, type Stock } from "./powers";
import type { Texts } from "./texts";

const LIST = "grid min-h-0 flex-1 touch-pan-y content-evenly gap-1 overflow-y-auto";
const CARD =
  "flex w-full items-center gap-2 border-2 border-(color:--ink) bg-(color:--paper) px-1.5 py-1 text-left leading-none enabled:hover:bg-(color:--gold-soft) disabled:bg-[#e8dcc8] focus-visible:outline-3 focus-visible:outline-[#2858a0]";

function Price({ t, coins }: { t: Texts; coins: number }) {
  return (
    <span className="flex items-center gap-1 text-xl leading-none">
      <CoinIcon className="size-5" />
      <span className="sr-only">{t.coins(coins)}</span>
      <span aria-hidden="true">{coins}</span>
    </span>
  );
}

export function PowerIcon({ id, className }: { id: PowerId; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 32, 32);
    drawPowerIcon(ctx, id);
  }, [id]);
  return <canvas ref={ref} width={32} height={32} className={cn("shrink-0 [image-rendering:pixelated]", className)} aria-hidden="true" />;
}

function PanIcon({ cookware }: { cookware: Cookware }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 50, 32);
    drawCookware(ctx, cookware, { x: 16, y: 16, r: 15, handle: "right" });
  }, [cookware]);
  return <canvas ref={ref} width={50} height={32} className="w-[calc(var(--u)*37.8)] shrink-0 [image-rendering:pixelated]" aria-hidden="true" />;
}

function CookwareList({
  t,
  coins,
  owned,
  selected,
  unlocked,
  onTake,
}: {
  t: Texts;
  coins: number;
  owned: readonly Cookware[];
  selected: Cookware;
  /** Último nivel abierto. */
  unlocked: number;
  onTake: (cookware: Cookware) => void;
}) {
  return (
    <ul className={LIST}>
      {cookwares.map((cookware) => {
        const inUse = cookware === selected;
        const isOwned = owned.includes(cookware);
        const locked = !isOwned && unlocked < cookware.fromLevel;
        const affordable = coins >= cookware.price;
        return (
          <li key={cookware.id}>
            <button
              type="button"
              aria-pressed={inUse}
              disabled={locked || (!isOwned && !affordable)}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => onTake(cookware)}
              className={cn(CARD, inUse && "bg-(color:--gold-soft)")}
            >
              <PanIcon cookware={cookware} />
              <span className="grid flex-1 gap-1">
                <span className="flex items-center justify-between gap-1 text-2xl leading-none">
                  {t.cookware[cookware.id]}
                  {isOwned ? (
                    <span className={cn("text-lg leading-none", inUse && "text-(color:--accent)")}>{inUse ? t.inUse : t.use}</span>
                  ) : (
                    <Price t={t} coins={cookware.price} />
                  )}
                </span>
                {locked && (
                  <span className="flex items-center gap-1 text-lg leading-none text-(color:--accent)">
                    <Lock size={14} aria-hidden="true" /> {t.reachLevel(cookware.fromLevel)}
                  </span>
                )}
                <span className="text-base leading-none">
                  {cookware.price === 0 ? t.basicPan : <>{t.faster(Math.round((cookware.speed - 1) * 100))}<br />{t.longer(cookware.hold)}</>}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PowerList({ t, coins, stock, onBuy }: { t: Texts; coins: number; stock: Stock; onBuy: (power: Power) => void }) {
  return (
    <ul className={LIST}>
      {powers.map((power) => (
        <li key={power.id}>
          <button
            type="button"
            disabled={coins < power.price}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onBuy(power)}
            className={cn(CARD, "py-2")}
          >
            <PowerIcon id={power.id} className="w-[calc(var(--u)*30.6)]" />
            <span className="grid flex-1 gap-1">
              <span className="flex items-center justify-between gap-1 text-[calc(var(--u)*12.6)] leading-none">
                {t.powers[power.id].name}
                <Price t={t} coins={power.price} />
              </span>
              <span className="text-base leading-none">{t.powers[power.id].detail}</span>
              <span className="text-base leading-none text-(color:--accent)">{t.have(stock[power.id])}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Shop({
  t,
  coins,
  stock,
  onBuy,
  ...pans
}: Parameters<typeof CookwareList>[0] & Parameters<typeof PowerList>[0]) {
  const [tab, setTab] = useState<"pans" | "powers">("pans");
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5">
        {(["pans", "powers"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setTab(id)}
            className={cn(
              "min-h-11 border-2 border-(color:--ink) text-xl focus-visible:outline-3 focus-visible:outline-[#2858a0]",
              tab === id ? "bg-(color:--accent) text-(color:--paper)" : "bg-(color:--paper) hover:bg-(color:--gold-soft)",
            )}
          >
            {id === "pans" ? t.pansTab : t.powersTab}
          </button>
        ))}
      </div>
      {tab === "pans" ? <CookwareList t={t} coins={coins} {...pans} /> : <PowerList t={t} coins={coins} stock={stock} onBuy={onBuy} />}
    </>
  );
}
