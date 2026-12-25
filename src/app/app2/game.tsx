"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { Button } from "@/shared/ui/button";

const DURATION_MS = 15_000;
const randomSpot = () => ({ x: 10 + Math.random() * 80, y: 10 + Math.random() * 80 });

export function Game() {
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(DURATION_MS);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (phase !== "playing") return;
    const end = performance.now() + DURATION_MS;
    const timer = setInterval(() => {
      const remaining = Math.max(0, end - performance.now());
      setLeft(remaining);
      if (remaining === 0) setPhase("over");
    }, 100);
    return () => clearInterval(timer);
  }, [phase]);

  function start() {
    setScore(0);
    setLeft(DURATION_MS);
    setSpot(randomSpot());
    setPhase("playing");
  }

  return (
    <>
      <div className="flex justify-between text-lg tabular-nums">
        <span>Puntos: {score}</span>
        <span>{(left / 1000).toFixed(1)} s</span>
      </div>
      <div className="relative aspect-square touch-manipulation overflow-hidden rounded-2xl border border-line bg-panel select-none">
        {phase === "playing" ? (
          <motion.button
            key={score}
            type="button"
            aria-label="Objetivo"
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            onPointerDown={() => {
              setScore((s) => s + 1);
              setSpot(randomSpot());
            }}
            className="absolute -mt-7 -ml-7 size-14 rounded-full bg-accent"
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
          />
        ) : (
          <div className="grid h-full place-content-center justify-items-center gap-4">
            {phase === "over" && <p className="text-xl">¡Tiempo! Hiciste {score} puntos</p>}
            <Button onClick={start}>{phase === "over" ? "Jugar otra vez" : "Empezar"}</Button>
          </div>
        )}
      </div>
      <Leaderboard game="app2" score={phase === "over" ? score : null} />
    </>
  );
}
