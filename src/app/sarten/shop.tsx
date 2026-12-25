import { useEffect, useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { CoinIcon } from "./coin-icon";
import { type Cookware, cookwares } from "./cookware";
import { drawCookware } from "./draw";
import type { Texts } from "./texts";

function PanIcon({ cookware }: { cookware: Cookware }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 50, 32);
    drawCookware(ctx, cookware, { x: 16, y: 16, r: 15, handle: "right" });
  }, [cookware]);
  return <canvas ref={ref} width={50} height={32} className="w-[24cqw] shrink-0 [image-rendering:pixelated]" aria-hidden="true" />;
}

export function CookwareList({
  t,
  coins,
  owned,
  selected,
  onTake,
}: {
  t: Texts;
  coins: number;
  owned: readonly Cookware[];
  selected: Cookware;
  onTake: (cookware: Cookware) => void;
}) {
  return (
    <ul className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-1.5 overflow-y-auto">
      {cookwares.map((cookware) => {
        const inUse = cookware === selected;
        const isOwned = owned.includes(cookware);
        const affordable = coins >= cookware.price;
        return (
          <li key={cookware.id}>
            <button
              type="button"
              aria-pressed={inUse}
              disabled={!isOwned && !affordable}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => onTake(cookware)}
              className={cn(
                "flex w-full items-center gap-2 border-2 border-[#3a2030] bg-[#fff8e4] p-1.5 text-left leading-none enabled:hover:bg-[#fce08c] focus-visible:outline-3 focus-visible:outline-[#2858a0]",
                inUse && "bg-[#fce08c]",
                !isOwned && !affordable && "bg-[#e8dcc8]",
              )}
            >
              <PanIcon cookware={cookware} />
              <span className="grid flex-1 gap-1">
                <span className="flex items-center justify-between gap-1 text-2xl leading-none">
                  {t.cookware[cookware.id]}
                  {isOwned ? (
                    <span className={cn("text-lg leading-none", inUse && "text-[#d8402c]")}>{inUse ? t.inUse : t.use}</span>
                  ) : (
                    <span className="flex items-center gap-1 text-xl leading-none">
                      <CoinIcon className="size-5" />
                      <span className="sr-only">{t.coins(cookware.price)}</span>
                      <span aria-hidden="true">{cookware.price}</span>
                    </span>
                  )}
                </span>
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
