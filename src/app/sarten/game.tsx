"use client";

import { Heart, Lock, Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { type ComponentProps, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { ColorGuide } from "./color-guide";
import { drawGame, drawTitle, layoutFor, panAt, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { type Recipe, recipes } from "./eggs";
import { act, createWorld, LIVES, mostCooked, STEP, step, type Verdict, type World } from "./engine";
import { LAST_LEVEL, levelConfig, newsFor, readUnlocked, unlockAfter } from "./levels";
import { createSound, type Sound } from "./sound";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "sarten:muted";
const BEST_KEY = "sarten:record-huevos";

type Phase = "menu" | "levels" | "help" | "guide" | "intro" | "playing" | "won" | "over";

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
        "min-h-11 border-4 border-white bg-black px-3 text-xs hover:bg-[#d82800] focus-visible:bg-[#d82800] focus-visible:outline-none disabled:border-[#7c7c8c] disabled:bg-black disabled:text-[#bcbcbc]",
        className,
      )}
      {...props}
    />
  );
}

const readHud = (world: World) => ({
  score: world.score,
  lives: world.lives,
  streak: world.streak,
  served: world.served,
  recipe: world.pans[0].recipe.name,
  action: world.pans[0].stage === 0 ? world.pans[0].recipe.action : "Servir",
  verdicts: world.pans.map((pan) => (pan.phase === "acting" || pan.phase === "leaving" ? pan.verdict : null)),
});

/** Cuánto se oye freír, según las sartenes al fuego y lo fuerte que esté cada una. */
function fryingLevel(world: World) {
  const heat = world.pans.reduce((sum, pan) => sum + (pan.phase === "cooking" ? pan.flame * (0.6 + pan.cooked * 0.4) : 0), 0);
  return heat > 0 ? Math.min(1, 0.4 + heat * 0.08) : 0;
}

const readBest = () => Number(localStorage.getItem(BEST_KEY)) || 0;

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  const platedRef = useRef<Recipe | null>(null);
  const phaseRef = useRef<Phase>("menu");
  const soundRef = useRef<Sound | null>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [level, setLevel] = useState(1);
  const [unlocked, setUnlocked] = useState(1);
  const [hud, setHud] = useState(() => readHud(createWorld()));
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    setBest(readBest());
    setUnlocked(readUnlocked(localStorage));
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

  /** Prepara un nivel. Al pasar de uno a otro se conservan los puntos. */
  function prepare(next: number, score = 0) {
    worldRef.current = createWorld(next, score);
    platedRef.current = null;
    setLevel(next);
    setHud(readHud(worldRef.current));
    goTo("intro");
  }

  function start() {
    goTo("playing");
    wakeSound().startMusic();
  }

  const cook = useCallback((index: number) => {
    if (phaseRef.current !== "playing") return;
    const world = worldRef.current;
    const pan = world.pans[index];
    const sound = wakeSound();
    const verdict = act(world, index);
    if (!verdict) return;
    if (verdict === "perfect") sound.perfect();
    else if (verdict === "good") sound.good();
    else sound.fail();
    if (pan.phase === "acting" && pan.recipe.id !== "frito") sound.stir();
  }, [wakeSound]);

  function onPointerDown(event: PointerEvent) {
    const box = canvasRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((event.clientX - box.left) / box.width) * SCREEN_WIDTH;
    const y = ((event.clientY - box.top) / box.height) * SCREEN_HEIGHT;
    cook(panAt(worldRef.current.pans.length, x, y));
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (phaseRef.current !== "playing") return;
      if (event.target instanceof Element && event.target.closest("input, button, a")) return;
      const digit = /^(?:Digit|Numpad)([1-4])$/.exec(event.code);
      if (event.code !== "Space" && !digit) return;
      event.preventDefault();
      if (!event.repeat) cook(digit ? Number(digit[1]) - 1 : mostCooked(worldRef.current));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cook]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let previous = performance.now();
    let pending = 0;
    let shown = "";

    function finish(world: World) {
      const sound = soundRef.current;
      sound?.sizzle(0);
      const record = Math.max(world.score, readBest());
      localStorage.setItem(BEST_KEY, String(record));
      setBest(record);
      if (world.status === "won") {
        sound?.stopMusic();
        sound?.win();
        setUnlocked(unlockAfter(localStorage, world.level));
        goTo("won");
      } else {
        sound?.over();
        goTo("over");
      }
    }

    function loop(now: number) {
      const world = worldRef.current;
      const playing = phaseRef.current === "playing";
      // Tras una pausa larga (cambiar de pestaña) no se simula todo de golpe.
      pending += Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      while (pending >= STEP) {
        pending -= STEP;
        if (!playing || world.status !== "playing") continue;
        const landing = world.pans.find((pan) => pan.phase === "leaving" && pan.stage === 1 && (pan.verdict === "good" || pan.verdict === "perfect"));
        const recipe = landing?.recipe ?? null;
        for (const event of step(world)) {
          if (event === "burnt") soundRef.current?.fail();
          else soundRef.current?.crack();
        }
        if (landing && landing.phase !== "leaving") platedRef.current = recipe;
      }
      if (playing) {
        soundRef.current?.sizzle(fryingLevel(world));
        const next = readHud(world);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setHud(next);
        }
        if (world.status !== "playing") finish(world);
      }
      const title = phaseRef.current === "menu" || phaseRef.current === "help" || phaseRef.current === "guide" || phaseRef.current === "levels";
      if (title) drawTitle(ctx!, now / 1000);
      else drawGame(ctx!, world, platedRef.current, now / 1000);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [goTo]);

  const config = levelConfig(level);
  const news = newsFor(level);
  const newRecipe = recipes.find((recipe) => recipe.fromLevel === level);
  const inGame = phase === "playing" || phase === "won" || phase === "over" || phase === "intro";
  const finished = phase === "won" && level === LAST_LEVEL;

  return (
    <>
      <div
        onPointerDown={onPointerDown}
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
          aria-label="Estufa vista desde arriba, con huevos cocinándose en sartenes"
        />
        {phase === "menu" && (
          <div className="absolute inset-0 flex flex-col justify-between px-6 pt-[5%] pb-2">
            <div>
              <h2 className="text-lg leading-7 text-[#f8b800]">Sartén<br />Caliente</h2>
              {best > 0 && <p className="mt-3 text-[10px]">Récord {best}</p>}
            </div>
            <nav className="grid gap-1.5" aria-label="Menú del juego">
              <PixelButton onClick={() => prepare(unlocked)}>{unlocked > 1 ? `Seguir: nivel ${unlocked}` : "Cocinar"}</PixelButton>
              <PixelButton onClick={() => goTo("levels")}>Niveles</PixelButton>
              <PixelButton onClick={() => goTo("guide")}>Guía de color</PixelButton>
              <PixelButton onClick={() => goTo("help")}>Cómo jugar</PixelButton>
            </nav>
          </div>
        )}
        {phase === "levels" && (
          <div className="absolute inset-0 flex flex-col justify-between gap-2 bg-black/85 px-3 pt-6 pb-2">
            <h2 className="text-sm text-[#f8b800]">Niveles</h2>
            <ul className="grid flex-1 grid-cols-5 content-center gap-x-1 gap-y-3">
              {Array.from({ length: LAST_LEVEL }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  <PixelButton
                    className="grid w-full place-items-center border-2 px-0"
                    disabled={n > unlocked}
                    aria-label={n > unlocked ? `Nivel ${n}, bloqueado` : `Nivel ${n}`}
                    onClick={() => prepare(n)}
                  >
                    {n > unlocked ? <Lock size={14} /> : n}
                  </PixelButton>
                </li>
              ))}
            </ul>
            <p className="text-[10px] leading-5">Una sartén más en cada fila</p>
            <PixelButton onClick={() => goTo("menu")}>Volver</PixelButton>
          </div>
        )}
        {phase === "guide" && (
          <div className="absolute inset-0 flex flex-col justify-between gap-2 bg-black/90 px-3 pt-6 pb-2">
            <h2 className="pr-10 text-sm text-[#f8b800]">Guía de color</h2>
            <ul className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-2 overflow-y-auto text-[10px]">
              {recipes.map((recipe) => (
                <li key={recipe.id} className="grid gap-1.5">
                  <span>
                    {recipe.name}
                    {recipe.fromLevel > 1 && <span className="text-[8px] text-[#a4c4fc]"> desde nivel {recipe.fromLevel}</span>}
                  </span>
                  <ColorGuide recipe={recipe} />
                </li>
              ))}
            </ul>
            <p className="text-[9px] leading-4">Si el huevo brilla, está perfecto</p>
            <PixelButton onClick={() => goTo("menu")}>Volver</PixelButton>
          </div>
        )}
        {phase === "help" && (
          <div className="absolute inset-0 flex flex-col justify-between gap-2 bg-black/85 px-3 pt-6 pb-2 text-left text-[9px] leading-4">
            <div className="grid gap-2.5">
              <h2 className="text-center text-sm text-[#f8b800]">Cómo jugar</h2>
              <p>Mira el color del huevo. Toca la sartén cuando sea igual al del <span className="text-[#f8b800]">marco amarillo</span> de su guía.</p>
              <p>Primero volteas, revuelves o doblas el huevo. Luego lo sirves.</p>
              <p>Si brilla, es perfecto: varios seguidos dan más puntos.</p>
              <p>Crudo o quemado, pierdes una vida.</p>
              <p>Cada 5 niveles hay una sartén más, y todo va más rápido.</p>
              <p>Con teclado: espacio, o 1 a 4 para elegir sartén.</p>
            </div>
            <PixelButton onClick={() => goTo("menu")}>Volver</PixelButton>
          </div>
        )}
        {inGame && (
          <>
            <p className="absolute top-3 left-2 flex gap-0.5" role="img" aria-label={`${hud.lives} vidas`}>
              {Array.from({ length: LIVES }, (_, i) => (
                <Heart key={i} size={16} strokeWidth={3} className={i < hud.lives ? "fill-[#d82800] text-white" : "fill-black text-[#7c7c8c]"} />
              ))}
            </p>
            <p data-testid="score" className="absolute inset-x-0 top-[3%] text-2xl">{hud.score}</p>
            <p className="absolute inset-x-0 top-[12.5%] text-[10px]">
              Nivel {level} · {hud.served}/{config.goal}
            </p>
            <p className="absolute bottom-[2.5%] left-[3%] w-[68%] text-left text-[9px] leading-4">
              {config.pans === 1 ? (
                <>
                  {hud.recipe}
                  <span className="block text-xs text-[#f8b800]">{hud.action}</span>
                </>
              ) : (
                "Toca cuando tenga el color marcado"
              )}
            </p>
          </>
        )}
        {phase === "playing" &&
          layoutFor(config.pans).map((spot, i) => {
            const verdict = hud.verdicts[i];
            if (!verdict) return null;
            return (
              <p
                key={i}
                style={{ left: `${(spot.x / SCREEN_WIDTH) * 100}%`, top: `${((spot.y - spot.r * 0.75) / SCREEN_HEIGHT) * 100}%` }}
                className={cn("absolute w-max -translate-x-1/2 -translate-y-1/2", config.pans === 1 ? "text-sm" : "text-[10px]", MESSAGES[verdict].color)}
              >
                {MESSAGES[verdict].text}
                {verdict === "perfect" && hud.streak > 1 && <span className="mt-1.5 block text-[9px]">Racha x{hud.streak}</span>}
              </p>
            );
          })}
        {phase === "intro" && (
          <Panel>
            <p>Nivel {level}</p>
            <p className="text-[10px] leading-5">
              Sirve {config.goal} huevos<br />
              {config.pans === 1 ? "1 sartén" : `${config.pans} sartenes`}
            </p>
            {news && <p className="text-[10px] leading-5 text-[#f8b800]">{news}</p>}
            {newRecipe && (
              <div className="grid w-[80cqw] gap-2">
                <ColorGuide recipe={newRecipe} />
                <p className="text-[9px] leading-4">Toca cuando el huevo tenga el color marcado</p>
              </div>
            )}
            <PixelButton onClick={start}>Cocinar</PixelButton>
          </Panel>
        )}
        {phase === "won" && (
          <Panel>
            <p className="text-[#f8b800]">{finished ? "¡Eres chef!" : `¡Nivel ${level}!`}</p>
            <p className="text-[10px] leading-5">{finished ? "Superaste todos los niveles" : `Llevas ${hud.score} puntos`}</p>
            {!finished && <PixelButton onClick={() => prepare(level + 1, hud.score)}>Siguiente</PixelButton>}
            <PixelButton onClick={() => goTo("menu")}>Menú</PixelButton>
          </Panel>
        )}
        {phase === "over" && (
          <Panel>
            <p>¡Sin vidas!</p>
            <p className="text-xs text-[#f8b800]">Récord {best}</p>
            <PixelButton onClick={() => prepare(level)}>Reintentar</PixelButton>
            <PixelButton onClick={() => goTo("menu")}>Menú</PixelButton>
          </Panel>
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
      <Leaderboard game="sarten" score={(phase === "over" || finished) && hud.score > 0 ? hud.score : null} />
    </>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="@container absolute inset-0 grid place-content-center">
      <div className="grid gap-3 border-4 border-white bg-black px-4 py-5">{children}</div>
    </div>
  );
}
