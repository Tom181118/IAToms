"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Jersey_15 } from "next/font/google";
import { type ComponentProps, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { ColorGuide } from "./color-guide";
import { drawGame, drawTitle, layoutFor, panAt, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { type Recipe, recipes } from "./eggs";
import { act, createWorld, LIVES, mostCooked, STEP, step, type Verdict, type World } from "./engine";
import { LAST_LEVEL, levelConfig, newsFor, readUnlocked, unlockAfter } from "./levels";
import { createSound, type Sound } from "./sound";

const pixelFont = Jersey_15({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "sarten:muted";
const BEST_KEY = "sarten:record-huevos";

type Phase = "menu" | "levels" | "help" | "guide" | "intro" | "playing" | "won" | "over";

const MESSAGES: Record<Verdict, { text: string; color: string }> = {
  raw: { text: "¡Está crudo!", color: "text-[#b4e4f8]" },
  good: { text: "¡Rico!", color: "text-[#fff8e4]" },
  perfect: { text: "¡En su punto!", color: "text-[#f8d048]" },
  burnt: { text: "¡Al carbón!", color: "text-[#ff9c80]" },
};

const OUTLINE = "[text-shadow:2px_0_#3a2030,-2px_0_#3a2030,0_2px_#3a2030,0_-2px_#3a2030,1px_1px_#3a2030,-1px_1px_#3a2030,1px_-1px_#3a2030,-1px_-1px_#3a2030]";

/** Silueta de huevo hecha a escalones, como los dibujos. */
const EGG_CLIP =
  "[clip-path:polygon(35%_0,65%_0,65%_6%,78%_6%,78%_18%,88%_18%,88%_34%,96%_34%,96%_74%,88%_74%,88%_88%,74%_88%,74%_100%,26%_100%,26%_88%,12%_88%,12%_74%,4%_74%,4%_34%,12%_34%,12%_18%,22%_18%,22%_6%,35%_6%)]";

/** Hojas del recetario: papel rayado en celeste. */
const NOTEBOOK =
  "absolute inset-0 flex flex-col justify-between gap-2 bg-[#fff8e4] bg-[repeating-linear-gradient(#0000_0_22px,#c4e8f8_22px_24px)] px-3 pt-4 pb-3";

function GameButton({ className, main = false, ...props }: ComponentProps<"button"> & { main?: boolean }) {
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "min-h-11 border-2 border-b-[6px] border-[#3a2030] px-3 text-2xl active:border-b-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2858a0]",
        main ? "bg-[#d8402c] text-[#fff8e4] hover:bg-[#b83020]" : "bg-[#fff8e4] hover:bg-[#fce08c]",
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
        className={`${pixelFont.className} @container [font-synthesis:none] relative mx-auto w-[min(100%,46dvh)] min-w-60 cursor-pointer touch-none overflow-hidden border-4 border-[#f8c84c] text-center text-[#3a2030] select-none`}
      >
        <canvas
          ref={canvasRef}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          className="block aspect-[9/14] w-full [image-rendering:pixelated]"
          role="img"
          aria-label="Doña Clueca, una gallina con pañuelo, vigila una estufa con huevos cocinándose en sartenes"
        />
        {phase === "menu" && (
          <div className="absolute inset-0 flex flex-col justify-between px-6 pb-3">
            <h2 className="absolute top-0 left-[28.9%] grid h-[14.8%] w-[47.8%] place-content-center text-[12cqw] leading-[0.8] text-[#d8402c]">
              Sartén<br />Caliente
            </h2>
            <nav className="mt-auto grid gap-1.5" aria-label="Menú del juego">
              {best > 0 && <p className={`text-2xl text-[#f8d048] ${OUTLINE}`}>Récord: {best}</p>}
              <GameButton main onClick={() => prepare(unlocked)}>{unlocked > 1 ? `Seguir en el nivel ${unlocked}` : "A cocinar"}</GameButton>
              <GameButton onClick={() => goTo("levels")}>Niveles</GameButton>
              <GameButton onClick={() => goTo("guide")}>Guía de color</GameButton>
              <GameButton onClick={() => goTo("help")}>Cómo jugar</GameButton>
            </nav>
          </div>
        )}
        {phase === "levels" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-[#d8402c]">Elige un huevo</h2>
            <ul className="grid flex-1 grid-cols-5 content-center gap-x-1 gap-y-2 border-2 border-[#3a2030] bg-[#a8b4b0] p-1.5">
              {Array.from({ length: LAST_LEVEL }, (_, i) => i + 1).map((n) => {
                const locked = n > unlocked;
                return (
                  <li key={n} className="bg-[#8c9894] p-0.5">
                    <button
                      type="button"
                      disabled={locked}
                      aria-label={locked ? `Nivel ${n}, bloqueado` : `Nivel ${n}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => prepare(n)}
                      className={cn(
                        "grid h-14 w-full place-items-center text-3xl focus-visible:bg-[#f8b800] focus-visible:outline-none",
                        EGG_CLIP,
                        locked ? "bg-[#74807c] text-[#d0d8d4]" : n === unlocked ? "bg-[#f8c84c]" : "bg-[#fcf0d4] hover:bg-[#f8c84c]",
                      )}
                    >
                      {n}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="bg-[#fff8e4] text-xl">Una sartén más en cada fila</p>
            <GameButton onClick={() => goTo("menu")}>Volver</GameButton>
          </div>
        )}
        {phase === "guide" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-[#d8402c]">Guía de color</h2>
            <ul className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-1 overflow-y-auto">
              {recipes.map((recipe) => (
                <li key={recipe.id} className="grid gap-1 text-2xl leading-none ">
                  <span>
                    {recipe.name}
                    {recipe.fromLevel > 1 && <span className="text-lg "> desde el nivel {recipe.fromLevel}</span>}
                  </span>
                  <ColorGuide recipe={recipe} />
                </li>
              ))}
            </ul>
            <p className="bg-[#fff8e4] text-xl leading-5">Si el huevo brilla, está en su punto</p>
            <GameButton onClick={() => goTo("menu")}>Volver</GameButton>
          </div>
        )}
        {phase === "help" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-[#d8402c]">Cómo jugar</h2>
            <div className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-2 overflow-y-auto text-left text-xl leading-5">
              <p>Doña Clueca es muy exigente con sus huevos.</p>
              <p>Toca la sartén cuando el huevo tenga el color del <b className="text-[#d8402c]">marco amarillo</b> de su guía.</p>
              <p>Primero volteas, revuelves o doblas. Luego sirves.</p>
              <p>Si brilla, está en su punto: varios seguidos dan más puntos.</p>
              <p>Cada huevo crudo o quemado te cuesta una pluma. Tienes tres.</p>
              <p>Cada 5 niveles hay una sartén más, y todo va más rápido.</p>
              <p>Con teclado: espacio, o 1 a 4 para elegir sartén.</p>
            </div>
            <GameButton onClick={() => goTo("menu")}>Volver</GameButton>
          </div>
        )}
        {inGame && (
          <>
            <p className="sr-only" role="status">{hud.lives} plumas</p>
            <div className="absolute top-0 left-[32.2%] grid h-[14.8%] w-[41.1%] place-content-center leading-none">
              <p className="text-[6cqw]">Nivel {level}</p>
              <p data-testid="score" className="text-[11cqw] leading-[0.75] text-[#d8402c]">{hud.score}</p>
              <p className="text-[6cqw]">{hud.served}/{config.goal} huevos</p>
            </div>
            <div className="absolute top-[90.4%] left-[5.6%] grid h-[7.5%] w-[48.9%] content-center px-[2%] text-left text-[6cqw] leading-none">
              {config.pans === 1 ? (
                <p>
                  {hud.recipe}
                  <b className="block text-[7cqw] leading-[0.9] text-[#d8402c]">{hud.action}</b>
                </p>
              ) : (
                <p className="leading-[0.95]">Espera el color<br />marcado y toca</p>
              )}
            </div>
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
                className={cn(
                  "absolute w-max -translate-x-1/2 -translate-y-1/2 leading-none ",
                  OUTLINE,
                  config.pans === 1 ? "text-[11cqw]" : "text-[7.5cqw]",
                  MESSAGES[verdict].color,
                )}
              >
                {MESSAGES[verdict].text}
                {verdict === "perfect" && hud.streak > 1 && <span className="mt-1 block text-[6cqw]">{hud.streak} seguidos</span>}
              </p>
            );
          })}
        {phase === "intro" && (
          <Ticket title={`Comanda ${level}`}>
            <p className="text-2xl leading-6">
              {config.goal} huevos<br />
              {config.pans === 1 ? "1 sartén" : `${config.pans} sartenes`}
            </p>
            {news && <p className="text-2xl leading-5 text-[#d8402c]">{news}</p>}
            {newRecipe && (
              <>
                <ColorGuide recipe={newRecipe} />
                <p className="text-xl leading-5">Toca cuando el huevo tenga el color marcado</p>
              </>
            )}
            <GameButton main onClick={start}>Cocinar</GameButton>
          </Ticket>
        )}
        {phase === "won" && (
          <Ticket title={finished ? "¡Cocina maestra!" : "¡Pedido listo!"}>
            <p className="text-2xl leading-6">
              {finished ? "Doña Clueca está orgullosa de ti" : `Nivel ${level} superado`}<br />
              {hud.score} puntos
            </p>
            {!finished && <GameButton main onClick={() => prepare(level + 1, hud.score)}>Siguiente comanda</GameButton>}
            <GameButton onClick={() => goTo("menu")}>Menú</GameButton>
          </Ticket>
        )}
        {phase === "over" && (
          <Ticket title="¡Sin plumas!">
            <p className="text-2xl leading-6">
              Doña Clueca te echó de su cocina<br />
              Récord: {best}
            </p>
            <GameButton main onClick={() => prepare(level)}>Reintentar</GameButton>
            <GameButton onClick={() => goTo("menu")}>Menú</GameButton>
          </Ticket>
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
          className="absolute top-1 right-1 grid size-11 place-items-center border-2 border-[#3a2030] bg-[#f8c84c]"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      <Leaderboard game="sarten" score={(phase === "over" || finished) && hud.score > 0 ? hud.score : null} />
    </>
  );
}

/** Comanda de papel con el borde de abajo rasgado. */
function Ticket({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#3a2030]/45">
      <div className="grid w-[84%] gap-3 bg-[#fff8e4] px-4 pt-4 pb-7 [clip-path:polygon(0_0,100%_0,100%_calc(100%-10px),95%_100%,90%_calc(100%-10px),85%_100%,80%_calc(100%-10px),75%_100%,70%_calc(100%-10px),65%_100%,60%_calc(100%-10px),55%_100%,50%_calc(100%-10px),45%_100%,40%_calc(100%-10px),35%_100%,30%_calc(100%-10px),25%_100%,20%_calc(100%-10px),15%_100%,10%_calc(100%-10px),5%_100%,0_calc(100%-10px))]">
        <h2 className="border-b-2 border-dashed border-[#3a2030] pb-2 text-4xl leading-8 ">{title}</h2>
        {children}
      </div>
    </div>
  );
}
