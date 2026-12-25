"use client";

import { Heart, Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { type ComponentProps, useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { drawGame, drawTitle, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { createWorld, LIVES, STEP, step, toss, type Verdict } from "./engine";
import { foods } from "./foods";
import { createSound, type Sound } from "./sound";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "sarten:muted";
const BEST_KEY = "sarten:best";
/** Los toques justo al perder se ignoran para no reiniciar sin querer. */
const RESTART_DELAY = 800;

type Phase = "menu" | "help" | "playing" | "over";

const MESSAGES: Record<Verdict, { text: string; color: string }> = {
  raw: { text: "¡Crudo!", color: "text-[#a4c4fc]" },
  good: { text: "¡Bien!", color: "text-[#58d854]" },
  perfect: { text: "¡Perfecto!", color: "text-[#f8b800]" },
  burnt: { text: "¡Quemado!", color: "text-[#f87858]" },
};

function PixelButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "min-h-11 border-4 border-white bg-black px-3 text-xs hover:bg-[#d82800] focus-visible:bg-[#d82800] focus-visible:outline-none",
        className,
      )}
      {...props}
    />
  );
}

const readHud = (world: ReturnType<typeof createWorld>) => ({
  score: world.score,
  lives: world.lives,
  streak: world.streak,
  food: world.food.name,
  action: world.side === 0 ? "Voltear" : "Servir",
  verdict: world.phase === "flipping" || world.phase === "leaving" ? world.verdict : null,
});

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<Phase>("menu");
  const overAt = useRef(0);
  const soundRef = useRef<Sound | null>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [hud, setHud] = useState(() => readHud(createWorld()));
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, []);

  const wakeSound = useCallback(() => {
    if (!soundRef.current) {
      soundRef.current = createSound();
      soundRef.current.setMuted(muted);
    }
    soundRef.current.unlock();
    return soundRef.current;
  }, [muted]);

  function toggleMuted() {
    const next = !muted;
    setMuted(next);
    soundRef.current?.setMuted(next);
    localStorage.setItem(MUTED_KEY, next ? "1" : "0");
  }

  const goTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const start = useCallback(() => {
    worldRef.current = createWorld();
    setHud(readHud(worldRef.current));
    goTo("playing");
    wakeSound().startMusic();
  }, [goTo, wakeSound]);

  const press = useCallback(() => {
    if (phaseRef.current === "over") {
      if (performance.now() - overAt.current > RESTART_DELAY) start();
      return;
    }
    if (phaseRef.current !== "playing") return;
    const sound = wakeSound();
    const verdict = toss(worldRef.current);
    if (verdict === "perfect") sound.perfect();
    else if (verdict === "good") sound.good();
    else if (verdict) sound.fail();
  }, [start, wakeSound]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" && event.code !== "ArrowUp") return;
      if (event.target instanceof Element && event.target.closest("input, button, a")) return;
      event.preventDefault();
      if (!event.repeat) press();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [press]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let previous = performance.now();
    let pending = 0;
    let shown = "";

    function loop(now: number) {
      const world = worldRef.current;
      const playing = phaseRef.current === "playing";
      // Tras una pausa larga (cambiar de pestaña) no se simula todo de golpe.
      pending += Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      while (pending >= STEP) {
        pending -= STEP;
        if (playing && step(world) === "burnt") soundRef.current?.fail();
      }
      if (playing) {
        soundRef.current?.sizzle(world.phase === "cooking" ? world.flame / 3 : 0);
        const next = readHud(world);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setHud(next);
        }
        if (world.over) {
          overAt.current = now;
          soundRef.current?.sizzle(0);
          soundRef.current?.over();
          const record = Math.max(world.score, Number(localStorage.getItem(BEST_KEY)) || 0);
          localStorage.setItem(BEST_KEY, String(record));
          setBest(record);
          goTo("over");
        }
      }
      if (phaseRef.current === "menu" || phaseRef.current === "help") drawTitle(ctx!, foods, now / 1000);
      else drawGame(ctx!, world, now / 1000);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [goTo]);

  const message = phase === "playing" && hud.verdict ? MESSAGES[hud.verdict] : null;

  return (
    <>
      <div
        onPointerDown={press}
        // En móvil el audio solo se desbloquea al levantar el dedo.
        onPointerUp={() => soundRef.current?.unlock()}
        className={`${pixelFont.className} relative mx-auto w-[min(100%,46dvh)] min-w-60 cursor-pointer touch-none overflow-hidden border-4 border-white text-center text-white select-none [text-shadow:1.5px_0_#000,-1.5px_0_#000,0_1.5px_#000,0_-1.5px_#000]`}
      >
        <canvas
          ref={canvasRef}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          className="block aspect-[9/14] w-full [image-rendering:pixelated]"
          role="img"
          aria-label="Estufa vista desde arriba, con comida cocinándose en una sartén"
        />
        {phase === "menu" && (
          <div className="absolute inset-0 flex flex-col justify-between px-6 pt-[14%] pb-2">
            <div>
              <h2 className="text-xl leading-8 text-[#f8b800]">Sartén<br />Caliente</h2>
              {best > 0 && <p className="mt-2 text-[10px]">Récord {best}</p>}
            </div>
            <nav className="grid gap-1.5" aria-label="Menú del juego">
              <PixelButton onClick={start}>Cocinar</PixelButton>
              <PixelButton onClick={() => goTo("help")}>Cómo jugar</PixelButton>
            </nav>
          </div>
        )}
        {phase === "help" && (
          <div className="absolute inset-0 flex flex-col justify-between gap-3 bg-black/85 px-4 pt-16 pb-2 text-left text-[10px] leading-5">
            <div className="grid gap-3">
              <h2 className="text-center text-sm text-[#f8b800]">Cómo jugar</h2>
              <p>Toca la pantalla o pulsa espacio cuando la barra llegue a la zona <span className="text-[#58d854]">verde</span>.</p>
              <p>Primero volteas la comida y luego la sirves.</p>
              <p>En <span className="text-[#f8b800]">amarillo</span> es perfecto: varios seguidos dan más puntos.</p>
              <p>Ojo con el fuego: si sube, se cocina más rápido.</p>
              <p>Cruda o quemada, pierdes una vida.</p>
            </div>
            <PixelButton onClick={() => goTo("menu")}>Volver</PixelButton>
          </div>
        )}
        {(phase === "playing" || phase === "over") && (
          <>
            <p className="absolute top-3 left-2 flex gap-0.5" role="img" aria-label={`${hud.lives} vidas`}>
              {Array.from({ length: LIVES }, (_, i) => (
                <Heart key={i} size={16} strokeWidth={3} className={i < hud.lives ? "fill-[#d82800] text-white" : "fill-black text-[#7c7c8c]"} />
              ))}
            </p>
            <p data-testid="score" className="absolute inset-x-0 top-[5%] text-3xl">{hud.score}</p>
            <p className="absolute inset-x-0 top-[15%] text-[10px]">{hud.food}</p>
          </>
        )}
        {phase === "playing" && (
          <>
            {message && (
              <p className={`absolute inset-x-0 top-[30%] text-sm ${message.color}`}>
                {message.text}
                {hud.streak > 1 && <span className="mt-2 block text-[10px]">Racha x{hud.streak}</span>}
              </p>
            )}
            <p className="absolute inset-x-0 bottom-[3%] text-xs">{hud.action}</p>
          </>
        )}
        {phase === "over" && (
          <div className="absolute inset-0 grid place-content-center">
            <div className="grid gap-4 border-4 border-white bg-black px-4 py-5">
              <p>¡Cocina cerrada!</p>
              <p className="text-xs text-[#f8b800]">Récord {best}</p>
              <p className="text-[10px] leading-5">Toca para volver a cocinar</p>
              <PixelButton onClick={() => goTo("menu")}>Menú</PixelButton>
            </div>
          </div>
        )}
        <button
          type="button"
          aria-label={muted ? "Activar sonido" : "Silenciar"}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            toggleMuted();
            // Con ratón o dedo, suelta el foco para que espacio siga jugando.
            if (event.detail > 0) event.currentTarget.blur();
          }}
          className="absolute top-2 right-2 grid size-11 place-items-center border-2 border-white bg-black"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      <Leaderboard game="sarten" score={phase === "over" && hud.score > 0 ? hud.score : null} />
    </>
  );
}
