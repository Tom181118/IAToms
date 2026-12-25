"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { draw } from "./draw";
import { createWorld, HEIGHT, lift, STEP, step, WIDTH } from "./engine";

/** Evita reiniciar sin querer con el último toque antes de chocar. */
const RESTART_DELAY_MS = 500;

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<"ready" | "playing" | "over">("ready");
  const crashedAt = useRef(0);
  const [phase, setPhase] = useState(phaseRef.current);
  const [score, setScore] = useState(0);

  const press = useCallback(() => {
    if (phaseRef.current === "over") {
      if (performance.now() - crashedAt.current < RESTART_DELAY_MS) return;
      worldRef.current = createWorld();
      setScore(0);
    }
    phaseRef.current = "playing";
    setPhase("playing");
    lift(worldRef.current);
  }, []);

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
          phaseRef.current = "over";
          setPhase("over");
        }
      }

      const scale = canvas!.clientWidth * window.devicePixelRatio;
      const width = Math.round(scale);
      const height = Math.round((scale * HEIGHT) / WIDTH);
      if (canvas!.width !== width || canvas!.height !== height) {
        canvas!.width = width;
        canvas!.height = height;
      }
      ctx!.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
      draw(ctx!, world, now / 1000);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <div
        onPointerDown={press}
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
      </div>
      <Leaderboard game="helicoptero" score={phase === "over" && score > 0 ? score : null} />
    </>
  );
}
