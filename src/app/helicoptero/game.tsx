"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { addCoins, coinsFor, readCoins } from "./coins";
import { draw, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { createWorld, lift, STEP, step } from "./engine";
import { EXPLOSION_SECONDS } from "./explosion";
import { createSound, type Sound } from "./sound";
import { vehicleAt } from "./vehicles";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "helicoptero:muted";

type Phase = "ready" | "playing" | "exploding" | "over";

function CoinIcon() {
  return (
    <svg viewBox="0 0 8 8" className="size-4" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#0b0b14" d="M2 0h4v1h1v1h1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-4h1v-1h1z" />
      <path fill="#f8b800" d="M2 1h4v1h1v4h-1v1h-4v-1h-1v-4h1z" />
      <path fill="#fcfcfc" d="M2 2h1v3h-1z" />
      <path fill="#a86020" d="M4 2h1v4h-1z" />
    </svg>
  );
}

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<Phase>("ready");
  const crashedAt = useRef(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const soundRef = useRef<Sound | null>(null);
  const [muted, setMuted] = useState(false);
  const [coins, setCoins] = useState(0);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    setCoins(readCoins(localStorage));
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, []);

  function toggleMuted() {
    const next = !muted;
    setMuted(next);
    soundRef.current?.setMuted(next);
    localStorage.setItem(MUTED_KEY, next ? "1" : "0");
  }

  const press = useCallback(() => {
    if (!soundRef.current) {
      soundRef.current = createSound();
      soundRef.current.setMuted(muted);
    }
    soundRef.current.unlock();
    // Los toques durante la explosión se ignoran para no reiniciar sin querer.
    if (phaseRef.current === "exploding") return;
    if (phaseRef.current === "over") {
      worldRef.current = createWorld();
      setScore(0);
    }
    if (phaseRef.current !== "playing") {
      phaseRef.current = "playing";
      setPhase("playing");
      soundRef.current.startMusic();
    }
    lift(worldRef.current);
  }, [muted]);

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
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let frame = 0;
    let previous = performance.now();
    let pending = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function loop(now: number) {
      const world = worldRef.current;
      // Tras una pausa larga (cambiar de pestaña) no se simula todo de golpe.
      pending += Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      while (pending >= STEP) {
        pending -= STEP;
        if (phaseRef.current !== "playing") continue;
        const before = world.score;
        step(world);
        const earned = coinsFor(world.score) - coinsFor(before);
        if (earned > 0) setCoins(addCoins(localStorage, earned));
        if (vehicleAt(world.score) !== vehicleAt(before)) soundRef.current?.upgrade();
        else if (earned > 0) soundRef.current?.coin();
      }
      if (phaseRef.current === "playing") {
        setScore(world.score);
        if (world.crashed) {
          crashedAt.current = now;
          phaseRef.current = "exploding";
          setPhase("exploding");
          soundRef.current?.explode();
        }
      }
      const crashAge = (now - crashedAt.current) / 1000;
      if (phaseRef.current === "exploding" && crashAge >= EXPLOSION_SECONDS) {
        phaseRef.current = "over";
        setPhase("over");
      }

      draw(ctx!, world, now / 1000, crashAge, calm);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <div
        onPointerDown={press}
        // En móvil el audio solo se desbloquea al levantar el dedo.
        onPointerUp={() => soundRef.current?.unlock()}
        className={`${pixelFont.className} relative mx-auto w-[min(100%,46dvh)] min-w-60 cursor-pointer touch-none overflow-hidden border-4 border-white text-center text-white select-none [text-shadow:2px_2px_0_#000]`}
      >
        <canvas
          ref={canvasRef}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          className="block aspect-[9/14] w-full [image-rendering:pixelated]"
          role="img"
          aria-label="Helicóptero volando entre obstáculos"
        />
        <p className="absolute inset-x-0 top-4 text-3xl">{score}</p>
        <p className="absolute inset-x-0 top-15 text-[10px]">{vehicleAt(score).name}</p>
        <p className="absolute top-5 left-2 flex items-center gap-1 text-xs" aria-label={`${coins} monedas`}>
          <CoinIcon />
          {coins}
        </p>
        {phase === "ready" && (
          <p className="absolute inset-x-4 bottom-1/4 text-xs leading-6">Toca la pantalla o pulsa espacio para volar</p>
        )}
        {phase === "over" && (
          <div className="absolute inset-0 grid place-content-center">
            <div className="grid gap-4 border-4 border-white bg-black px-4 py-5">
              <p>¡Chocaste!</p>
              <p className="flex items-center justify-center gap-2 text-xs text-[#f8b800]">
                <CoinIcon />+{coinsFor(score)} {coinsFor(score) === 1 ? "moneda" : "monedas"}
              </p>
              <p className="text-[10px] leading-5">Toca para volver a jugar</p>
            </div>
          </div>
        )}
        <button
          type="button"
          aria-label={muted ? "Activar sonido" : "Silenciar"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            toggleMuted();
            // Con ratón o dedo, suelta el foco para que espacio siga volando.
            if (e.detail > 0) e.currentTarget.blur();
          }}
          className="absolute top-2 right-2 grid size-11 place-items-center border-2 border-white bg-black"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      <Leaderboard game="helicoptero" score={phase === "over" && score > 0 ? score : null} />
    </>
  );
}
