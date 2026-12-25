import { useEffect, useRef } from "react";
import { drawSample } from "./draw";
import { type Recipe, TONES } from "./eggs";
import type { Texts } from "./texts";

const WIDTH = 36;
const HEIGHT = 30;

function EggIcon({ recipe, tone }: { recipe: Recipe; tone: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawSample(ctx, recipe, tone, WIDTH / 2, HEIGHT / 2 - 1, 0.42);
  }, [recipe, tone]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} className="w-full [image-rendering:pixelated]" aria-hidden="true" />;
}

/** Los colores por los que pasa un huevo y qué hacer en cada uno. */
export function ColorGuide({ recipe, t }: { recipe: Recipe; t: Texts }) {
  const { name, action } = t.recipes[recipe.id];
  const labels = [t.raw, t.almost, action, t.serve, t.burnt];
  return (
    <div className="@container">
      <ol className="grid grid-cols-5 bg-(color:--slate) text-(color:--paper)" aria-label={t.colorsOf(name)}>
        {TONES.map((tone) => {
          const target = tone === 2 || tone === 3;
          return (
            <li key={tone} className={`grid border-2 pb-1 text-[5.6cqw] leading-none ${target ? "border-[#f8b800] text-[#f8b800]" : "border-transparent"}`}>
              <EggIcon recipe={recipe} tone={tone} />
              {labels[tone]}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
