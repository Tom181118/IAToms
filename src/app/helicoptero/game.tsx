"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { draw } from "./draw";
import { createWorld, HEIGHT, lift, STEP, step, WIDTH } from "./engine";
import { EXPLOSION_SECONDS } from "./explosion";
import { createSound, type Sound } from "./sound";

const MUTED_KEY = "helicoptero:muted";

type Phase = "ready" | "playing" | "exploding" | "over";

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<Phase>("ready");
  const crashedAt = useRef(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const soundRef = useRef<Sound | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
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
        if (phaseRef.current === "playing") step(world);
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

      const scale = canvas!.clientWidth * window.devicePixelRatio;
      const width = Math.round(scale);
      const height = Math.round((scale * HEIGHT) / WIDTH);
      if (canvas!.width !== width || canvas!.height !== height) {
        canvas!.width = width;
        canvas!.height = height;
      }
      ctx!.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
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
        className="relative mx-auto w-[min(100%,46dvh)] min-w-60 cursor-pointer touch-none overflow-hidden rounded-2xl border border-line text-center text-white select-none [text-shadow:0_2px_4px_#000]"
      >
        <canvas ref={canvasRef} className="block aspect-[9/14] w-full" role="img" aria-label="Helicóptero volando entre edificios" />
        <p className="absolute inset-x-0 top-4 text-5xl font-bold tabular-nums">{score}</p>
        {phase === "ready" && (
          <p className="absolute inset-x-4 bottom-1/4 text-lg font-medium">Toca la pantalla o pulsa espacio para volar</p>
        )}
        {phase === "over" && (
          <div className="absolute inset-0 grid place-content-center gap-2 bg-black/50">
            <p className="text-3xl font-bold">¡Chocaste!</p>
            <p className="text-lg">Toca para volver a jugar</p>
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
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-xl bg-black/40"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      <Leaderboard game="helicoptero" score={phase === "over" && score > 0 ? score : null} />
    </>
  );
}
