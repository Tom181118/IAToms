import type { PowerUpId } from "./powerups";

const HEART = "M1 1h2v1h2v-1h2v1h1v2h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1v-2h1z";

export function PowerIcon({ id, className = "size-6" }: { id: PowerUpId; className?: string }) {
  if (id === "double") return <span className={`${className} grid place-items-center text-[10px] text-[#f8b800]`}>2x</span>;
  return (
    <svg viewBox="0 0 8 8" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {id === "life" ? (
        <>
          <path fill="#d82800" d={HEART} />
          <path fill="#fcfcfc" d="M1 2h1v1h-1z" />
        </>
      ) : (
        <>
          <path fill="#6888fc" d="M2 0h4v8h-4z" />
          <path fill="#f8b800" d="M3 1h1v1h-1zM5 1h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1z" />
          <path
            fill="#d82800"
            d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1zM7 0h1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1z"
          />
        </>
      )}
    </svg>
  );
}
