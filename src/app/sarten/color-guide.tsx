import { useEffect, useRef } from "react";
import { drawSample } from "./draw";
import { type Recipe, TONES } from "./eggs";

const SIZE = 36;

function EggIcon({ recipe, tone }: { recipe: Recipe; tone: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    drawSample(ctx, recipe, tone, SIZE / 2, SIZE / 2, 0.5);
  }, [recipe, tone]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="w-full [image-rendering:pixelated]" aria-hidden="true" />;
}

/** Los colores por los que pasa un huevo y qué hacer en cada uno. */
export function ColorGuide({ recipe }: { recipe: Recipe }) {
  const labels = ["Crudo", "Casi", recipe.action, "Servir", "Quemado"];
  return (
    <div className="@container">
      <ol className="grid grid-cols-5 bg-[#5c6888]" aria-label={`Colores: ${recipe.name}`}>
        {TONES.map((tone) => {
          const target = tone === 2 || tone === 3;
          return (
            <li key={tone} className={`grid gap-1 border-2 pb-1 text-[2.4cqw] ${target ? "border-[#f8b800] text-[#f8b800]" : "border-transparent"}`}>
              <EggIcon recipe={recipe} tone={tone} />
              {labels[tone]}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
