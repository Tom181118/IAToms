"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { CoinIcon } from "./coin-icon";
import { addCoins, coinsFor } from "./coins";
import { draw } from "./draw";
import { clearTowers, createWorld, DEFAULT_HITBOX, lift, revive, STEP, step } from "./engine";
import { EXPLOSION_SECONDS } from "./explosion";
import { type Level, levels, readLevel, saveLevel } from "./levels";
import { LevelsScreen, MenuScreen, PixelButton, ShopScreen } from "./menu";
import { PowerIcon } from "./power-icon";
import { buyPowerUp, CLEAR_SECONDS, EMPTY_STOCK, type PowerUp, spendPowerUp } from "./powerups";
import { drawAirport, drawHangar } from "./scenes";
import { type Garage, readGarage, spendShip, takeShip } from "./shop";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./sky";
import { createSound, type Sound } from "./sound";
import { shipFor, type Vehicle, vehicles } from "./vehicles";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "helicoptero:muted";

type Screen = "menu" | "shop" | "levels";
type Phase = Screen | "ready" | "playing" | "exploding" | "over";

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef(levels[0]);
  const [level, setLevel] = useState(levels[0]);
  const worldRef = useRef(createWorld());
  const phaseRef = useRef<Phase>("menu");
  const crashedAt = useRef(0);
  const [phase, setPhase] = useState<Phase>("menu");
  const [score, setScore] = useState(0);
  const soundRef = useRef<Sound | null>(null);
  const [muted, setMuted] = useState(false);
  const [garage, setGarage] = useState<Garage>({
    coins: 0,
    owned: [vehicles[0]],
    selected: vehicles[0],
    stock: EMPTY_STOCK,
  });
  const [gameCoins, setGameCoins] = useState(0);
  const [clearLeft, setClearLeft] = useState(0);
  const doubleRef = useRef(false);
  const [double, setDouble] = useState(false);
  /** Nave de la partida actual. Al despegar se gasta, así que ya no coincide con la del garaje. */
  const shipRef = useRef(vehicles[0]);
  const [startShip, setStartShip] = useState(vehicles[0]);

  const refreshGarage = useCallback(() => setGarage(readGarage(localStorage, levelRef.current)), []);

  const prepareShip = useCallback(() => {
    shipRef.current = readGarage(localStorage, levelRef.current).selected;
    setStartShip(shipRef.current);
  }, []);

  const resetGame = useCallback(() => {
    worldRef.current = createWorld(levelRef.current.kinds);
    prepareShip();
    doubleRef.current = false;
    setDouble(false);
    setScore(0);
    setGameCoins(0);
    setClearLeft(0);
  }, [prepareShip]);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    levelRef.current = readLevel(localStorage);
    setLevel(levelRef.current);
    refreshGarage();
    resetGame();
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [refreshGarage, resetGame]);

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
    resetGame();
    phaseRef.current = next;
    setPhase(next);
  }

  function playLevel(next: Level) {
    saveLevel(localStorage, next);
    levelRef.current = next;
    setLevel(next);
    refreshGarage();
    goTo("ready");
  }

  function chooseShip(ship: Vehicle) {
    const result = takeShip(localStorage, levelRef.current, ship);
    if (result === "bought") wakeSound().upgrade();
    refreshGarage();
    prepareShip();
  }

  function buy(powerUp: PowerUp) {
    if (buyPowerUp(localStorage, powerUp)) wakeSound().upgrade();
    refreshGarage();
  }

  function removeTowers() {
    if (worldRef.current.crashed || worldRef.current.clearFor > 0) return;
    if (!spendPowerUp(localStorage, "clear")) return;
    clearTowers(worldRef.current, CLEAR_SECONDS);
    setClearLeft(CLEAR_SECONDS);
    wakeSound().upgrade();
    refreshGarage();
  }

  function continueWithLife() {
    if (phaseRef.current !== "over" || !spendPowerUp(localStorage, "life")) return;
    revive(worldRef.current);
    phaseRef.current = "ready";
    setPhase("ready");
    wakeSound().upgrade();
    refreshGarage();
  }

  const press = useCallback(() => {
    const inMenu = phaseRef.current === "menu" || phaseRef.current === "shop" || phaseRef.current === "levels";
    if (inMenu) return;
    const sound = wakeSound();
    // Los toques durante la explosión se ignoran para no reiniciar sin querer.
    if (phaseRef.current === "exploding") return;
    if (phaseRef.current === "over") {
      resetGame();
    }
    if (phaseRef.current !== "playing") {
      phaseRef.current = "playing";
      setPhase("playing");
      sound.startMusic();
      // Solo al empezar: seguir con una vida extra es la misma partida.
      if (worldRef.current.distance === 0) {
        doubleRef.current = spendPowerUp(localStorage, "double");
        setDouble(doubleRef.current);
        spendShip(localStorage, levelRef.current);
        refreshGarage();
      }
    }
    lift(worldRef.current);
  }, [wakeSound, resetGame, refreshGarage]);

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
        world.hitbox = shipFor(levelRef.current.fleet, before, shipRef.current).hitbox ?? DEFAULT_HITBOX;
        step(world);
        const earned = (coinsFor(world.score) - coinsFor(before)) * (doubleRef.current ? 2 : 1);
        if (earned > 0) {
          const coins = addCoins(localStorage, earned);
          setGameCoins((total) => total + earned);
          setGarage((garage) => ({ ...garage, coins }));
        }
        const { fleet } = levelRef.current;
        if (shipFor(fleet, world.score, shipRef.current) !== shipFor(fleet, before, shipRef.current)) soundRef.current?.upgrade();
        else if (earned > 0) soundRef.current?.coin();
      }
      if (phaseRef.current === "playing") {
        setScore(world.score);
        setClearLeft(Math.ceil(world.clearFor));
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

      if (phaseRef.current === "shop") drawHangar(ctx!, shipRef.current, now / 1000);
      else if (phaseRef.current === "menu" || phaseRef.current === "levels") drawAirport(ctx!, levelRef.current, shipRef.current, now / 1000);
      else draw(ctx!, world, levelRef.current, shipRef.current, now / 1000, crashAge, calm);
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
        className={`${pixelFont.className} relative mx-auto w-[min(100%,46dvh)] min-w-60 cursor-pointer touch-none overflow-hidden border-4 border-white text-center text-white select-none [text-shadow:1.5px_0_#000,-1.5px_0_#000,0_1.5px_#000,0_-1.5px_#000,1.5px_1.5px_#000,-1.5px_1.5px_#000,1.5px_-1.5px_#000,-1.5px_-1.5px_#000]`}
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
            <p className="absolute inset-x-0 top-15 text-[10px]">{shipFor(level.fleet, score, startShip).name}</p>
          </>
        )}
        {phase === "menu" && (
          <MenuScreen onPlay={() => goTo("ready")} onShop={() => goTo("shop")} onLevels={() => goTo("levels")} />
        )}
        {phase === "shop" && (
          <ShopScreen
            garage={garage}
            level={level}
            onChooseShip={chooseShip}
            onBuyPowerUp={buy}
            onBack={() => goTo("menu")}
          />
        )}
        {phase === "levels" && <LevelsScreen current={level} onPlay={playLevel} onBack={() => goTo("menu")} />}
        <p className="absolute top-4 left-2 flex items-center gap-1 bg-black p-1.5 text-xs" aria-label={`${garage.coins} monedas`}>
          <CoinIcon />
          {garage.coins}
          {double && <span className="text-[#f8b800]">x2</span>}
        </p>
        {!inMenu && clearLeft > 0 && (
          <p className="absolute top-20 left-1/2 w-max -translate-x-1/2 bg-black p-1.5 text-[10px] text-[#58f8d8]">Sin edificios {clearLeft}</p>
        )}
        {(phase === "ready" || phase === "playing") && clearLeft === 0 && garage.stock.clear > 0 && (
          <PixelButton
            aria-label={`Quitar edificios (tienes ${garage.stock.clear})`}
            onClick={(event) => {
              removeTowers();
              if (event.detail > 0) event.currentTarget.blur();
            }}
            className="absolute bottom-2 left-2 flex min-h-12 items-center gap-1 border-2 px-2"
          >
            <PowerIcon id="clear" />
            {garage.stock.clear}
          </PixelButton>
        )}
        {phase === "ready" && (
          <p className="absolute inset-x-4 bottom-1/4 text-xs leading-6">Toca la pantalla o pulsa espacio para volar</p>
        )}
        {phase === "over" && (
          <div className="absolute inset-0 grid place-content-center">
            <div className="grid gap-4 border-4 border-white bg-black px-4 py-5">
              <p>¡Chocaste!</p>
              <p className="flex items-center justify-center gap-2 text-xs text-[#f8b800]">
                <CoinIcon />+{gameCoins} {gameCoins === 1 ? "moneda" : "monedas"}
              </p>
              <p className="text-[10px] leading-5">Toca para volver a jugar</p>
              {garage.stock.life > 0 && (
                <PixelButton onClick={continueWithLife} className="flex items-center justify-center gap-2">
                  <PowerIcon id="life" className="size-4" /> Usar vida ({garage.stock.life})
                </PixelButton>
              )}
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
