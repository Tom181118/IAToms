"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { CoinIcon } from "./coin-icon";
import { addCoins, coinsFor } from "./coins";
import { draw, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { createWorld, lift, STEP, step } from "./engine";
import { EXPLOSION_SECONDS } from "./explosion";
import { LevelsScreen, MenuScreen, PixelButton, ShopScreen } from "./menu";
import { type Garage, readGarage, takeShip } from "./shop";
import { createSound, type Sound } from "./sound";
import { shipFor, type Vehicle, vehicles } from "./vehicles";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "helicoptero:muted";

type Screen = "menu" | "shop" | "levels";
type Phase = Screen | "ready" | "playing" | "exploding" | "over";

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<Phase>("menu");
  const crashedAt = useRef(0);
  const [phase, setPhase] = useState<Phase>("menu");
  const [score, setScore] = useState(0);
  const soundRef = useRef<Sound | null>(null);
  const [muted, setMuted] = useState(false);
  const [garage, setGarage] = useState<Garage>({ coins: 0, owned: [vehicles[0]], selected: vehicles[0] });
  const shipRef = useRef(vehicles[0]);

  const refreshGarage = useCallback(() => {
    const next = readGarage(localStorage);
    shipRef.current = next.selected;
    setGarage(next);
  }, []);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    refreshGarage();
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [refreshGarage]);

  function toggleMuted() {
    const next = !muted;
    setMuted(next);
    soundRef.current?.setMuted(next);
    localStorage.setItem(MUTED_KEY, next ? "1" : "0");
  }

  const wakeSound = useCallback(() => {
    if (!soundRef.current) {
      soundRef.current = createSound();
      soundRef.current.setMuted(muted);
    }
    soundRef.current.unlock();
    return soundRef.current;
  }, [muted]);

  /** Va a una pantalla del menú, o a "ready" para esperar el primer toque. */
  function goTo(next: Screen | "ready") {
    worldRef.current = createWorld();
    setScore(0);
    phaseRef.current = next;
    setPhase(next);
  }

  function chooseShip(ship: Vehicle) {
    const result = takeShip(localStorage, ship);
    if (result === "bought") wakeSound().upgrade();
    refreshGarage();
  }

  const press = useCallback(() => {
    const inMenu = phaseRef.current === "menu" || phaseRef.current === "shop" || phaseRef.current === "levels";
    if (inMenu) return;
    const sound = wakeSound();
    // Los toques durante la explosión se ignoran para no reiniciar sin querer.
    if (phaseRef.current === "exploding") return;
    if (phaseRef.current === "over") {
      worldRef.current = createWorld();
      setScore(0);
    }
    if (phaseRef.current !== "playing") {
      phaseRef.current = "playing";
      setPhase("playing");
      sound.startMusic();
    }
    lift(worldRef.current);
  }, [wakeSound]);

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
        if (earned > 0) {
          const coins = addCoins(localStorage, earned);
          setGarage((garage) => ({ ...garage, coins }));
        }
        if (shipFor(world.score, shipRef.current) !== shipFor(before, shipRef.current)) soundRef.current?.upgrade();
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

      draw(ctx!, world, shipRef.current, now / 1000, crashAge, calm);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  const inMenu = phase === "menu" || phase === "shop" || phase === "levels";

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
        {!inMenu && (
          <>
            <p data-testid="score" className="absolute inset-x-0 top-4 text-3xl">
              {score}
            </p>
            <p className="absolute inset-x-0 top-15 text-[10px]">{shipFor(score, garage.selected).name}</p>
          </>
        )}
        {phase === "menu" && (
          <MenuScreen onPlay={() => goTo("ready")} onShop={() => goTo("shop")} onLevels={() => goTo("levels")} />
        )}
        {phase === "shop" && <ShopScreen garage={garage} onChoose={chooseShip} onBack={() => goTo("menu")} />}
        {phase === "levels" && <LevelsScreen onPlay={() => goTo("ready")} onBack={() => goTo("menu")} />}
        <p className="absolute top-5 left-2 flex items-center gap-1 text-xs" aria-label={`${garage.coins} monedas`}>
          <CoinIcon />
          {garage.coins}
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
              <PixelButton onClick={() => goTo("menu")}>Menú</PixelButton>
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
