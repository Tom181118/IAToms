"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Volume2, VolumeX } from "lucide-react";
import { Press_Start_2P } from "next/font/google";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { readName, sendRecord } from "@/shared/games/player";
import { type InstallPrompt, isInstalled, type Platform, platformOf } from "@/shared/install";
import { isAdminMode, setAdminMode } from "./admin";
import { CoinIcon } from "./coin-icon";
import { addCoins, coinsFor } from "./coins";
import { draw } from "./draw";
import { clearTowers, createWorld, DEFAULT_HITBOX, lift, revive, STEP, step } from "./engine";
import { EXPLOSION_SECONDS } from "./explosion";
import { InstallScreen } from "./install-screen";
import { addCompleted, goalOf, isUnlocked, type Level, levels, readCompleted, readLevel, saveLevel } from "./levels";
import { LevelsScreen, MenuScreen, PixelButton, RankingScreen, ShopScreen } from "./menu";
import { AdminScreen, NameScreen } from "./player-screens";
import { PowerIcon } from "./power-icon";
import { buyPowerUp, CLEAR_SECONDS, EMPTY_STOCK, type PowerUp, spendPowerUp } from "./powerups";
import { readBest, saveBest } from "./record";
import { drawAirport, drawHangar } from "./scenes";
import { type Garage, readGarage, spendShip, takeShip } from "./shop";
import { marginsFor, MAX_BOTTOM, MAX_TOP, SCREEN_HEIGHT, SCREEN_WIDTH } from "./sky";
import { Splash } from "./splash";
import { createSound, type Sound } from "./sound";
import { shipFor, type Vehicle, vehicles } from "./vehicles";

const pixelFont = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "helicoptero:muted";

const INVITED_KEY = "helicoptero:invited";

const SCREENS = ["menu", "shop", "levels", "ranking", "install", "name", "admin"] as const;
type Screen = (typeof SCREENS)[number];
type Phase = Screen | "ready" | "playing" | "exploding" | "over";

const isScreen = (phase: Phase): phase is Screen => SCREENS.some((screen) => screen === phase);

/** Apunta el nivel como completado y devuelve lo que se le dice al jugador. */
function completeLevel(level: Level) {
  if (isAdminMode(localStorage)) return "¡Nivel completado!";
  const next = levels.find(({ requires }) => requires?.level === level);
  const wasLocked = next && !isUnlocked(localStorage, next);
  addCompleted(localStorage, level);
  if (!next?.requires || !wasLocked) return "¡Nivel completado!";
  if (isUnlocked(localStorage, next)) return `¡${next.name} desbloqueada!`;
  return `¡Nivel completado! ${readCompleted(localStorage, level)}/${next.requires.times}`;
}

export function Game() {
  const stageRef = useRef<HTMLDivElement>(null);
  const marginRef = useRef({ top: 0, bottom: 0 });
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
  /** Aviso de nivel completado. */
  const [notice, setNotice] = useState("");
  /** Nave de la partida actual. Al despegar se gasta, así que ya no coincide con la del garaje. */
  const shipRef = useRef(vehicles[0]);
  const [startShip, setStartShip] = useState(vehicles[0]);

  /** Pantalla a la que vuelve el ranking. */
  const [rankingFrom, setRankingFrom] = useState<"menu" | "over">("menu");
  const [nameFrom, setNameFrom] = useState<"ranking" | "over">("ranking");
  const [name, setName] = useState("");
  const [admin, setAdmin] = useState(false);
  const [best, setBest] = useState(0);
  const [record, setRecord] = useState<"sending" | "sent" | "unsent">("sending");
  const queryClient = useQueryClient();
  const [platform, setPlatform] = useState<Platform>("other");
  const [canInstall, setCanInstall] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);

  const refreshGarage = useCallback(() => setGarage(readGarage(localStorage, levelRef.current)), []);

  /** Sube los récords que falten por llegar al ranking. */
  const sendBests = useCallback(async () => {
    setRecord("sending");
    const sent = await Promise.all(
      levels.map((level) => {
        const score = readBest(localStorage, level);
        return score === 0 || sendRecord(localStorage, level.ranking, score);
      }),
    );
    setRecord(sent.every(Boolean) ? "sent" : "unsent");
    void queryClient.invalidateQueries({ queryKey: ["scores"] });
  }, [queryClient]);

  /** Al terminar la partida. En modo administrador no cuenta. */
  const finish = useCallback((score: number) => {
    if (isAdminMode(localStorage)) return;
    setBest(saveBest(localStorage, levelRef.current, score));
    if (readName(localStorage)) void sendBests();
  }, [sendBests]);

  const prepareShip = useCallback(() => {
    shipRef.current = readGarage(localStorage, levelRef.current).selected;
    setStartShip(shipRef.current);
  }, []);

  const resetGame = useCallback(() => {
    worldRef.current = createWorld(levelRef.current.kinds, levelRef.current.pace);
    prepareShip();
    doubleRef.current = false;
    setDouble(false);
    setScore(0);
    setGameCoins(0);
    setClearLeft(0);
    setNotice("");
  }, [prepareShip]);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    levelRef.current = readLevel(localStorage);
    setLevel(levelRef.current);
    setAdmin(isAdminMode(localStorage));
    setName(readName(localStorage));
    // Lo que quedó sin enviar la última vez, o con el nombre anterior.
    if (readName(localStorage)) void sendBests();
    refreshGarage();
    resetGame();
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [refreshGarage, resetGame, sendBests]);

  useEffect(() => {
    if (!notice) return;
    const hide = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(hide);
  }, [notice]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    // La zona de juego es igual en todas las pantallas; en las altas se ve más cielo y más suelo.
    const observer = new ResizeObserver(() => {
      const unit = stage.clientWidth / SCREEN_WIDTH;
      const margin = marginsFor(Math.ceil(stage.clientHeight / unit));
      const height = SCREEN_HEIGHT + margin.top + margin.bottom;
      marginRef.current = margin;
      if (canvas.height !== height) canvas.height = height;
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isInstalled()) return;
    const found = platformOf(navigator);
    setPlatform(found);
    setCanInstall(found !== "other");
    setCanFullscreen(document.fullscreenEnabled);
    if (found !== "other" && !localStorage.getItem(INVITED_KEY)) {
      localStorage.setItem(INVITED_KEY, "1");
      phaseRef.current = "install";
      setPhase("install");
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
      setCanInstall(true);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setCanInstall(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    await installPrompt?.prompt();
    // Chrome solo deja usar cada aviso una vez.
    setInstallPrompt(null);
    goTo("menu");
  }

  function toggleFullscreen() {
    // Si el navegador no quiere, se sigue jugando en la ventana.
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }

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

  /** Cambia de pantalla sin reiniciar la partida: desde el choque aún se puede volver y usar una vida. */
  function show(next: Screen | "over") {
    phaseRef.current = next;
    setPhase(next);
  }

  function showRanking(from: "menu" | "over") {
    setRankingFrom(from);
    show("ranking");
  }

  function askName(from: "ranking" | "over") {
    setNameFrom(from);
    show("name");
  }

  function saveName(saved: string) {
    setName(saved);
    void sendBests();
    show(nameFrom);
  }

  function changeAdmin(on: boolean) {
    setAdminMode(localStorage, on);
    setAdmin(on);
    levelRef.current = readLevel(localStorage);
    setLevel(levelRef.current);
    refreshGarage();
    goTo("levels");
  }

  /** Vuelve al menú, que ya muestra el aeropuerto de ese nivel. */
  function chooseLevel(next: Level) {
    saveLevel(localStorage, next);
    levelRef.current = next;
    setLevel(next);
    refreshGarage();
    goTo("menu");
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
    if (isScreen(phaseRef.current)) return;
    const sound = wakeSound();
    // Los toques durante la explosión se ignoran para no reiniciar sin querer.
    if (phaseRef.current === "exploding") return;
    if (phaseRef.current === "over") {
      resetGame();
    }
    if (phaseRef.current !== "playing") {
      phaseRef.current = "playing";
      setPhase("playing");
      sound.startMusic(levelRef.current.song);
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
        const goal = goalOf(levelRef.current);
        if (before < goal && world.score >= goal) setNotice(completeLevel(levelRef.current));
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
        finish(world.score);
      }

      const { top, bottom } = marginRef.current;
      if (phaseRef.current === "shop") drawHangar(ctx!, top + bottom, shipRef.current, now / 1000);
      else if (isScreen(phaseRef.current)) drawAirport(ctx!, top, levelRef.current, shipRef.current, now / 1000);
      else draw(ctx!, top, world, levelRef.current, shipRef.current, now / 1000, crashAge, calm);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [finish]);

  const inMenu = isScreen(phase);

  return (
    <main
      onPointerDown={press}
      // En móvil el audio solo se desbloquea al levantar el dedo.
      onPointerUp={() => soundRef.current?.unlock()}
      className={`${pixelFont.className} [container-type:size] fixed inset-0 grid cursor-pointer touch-none place-items-center overflow-hidden overscroll-none bg-black text-center text-white select-none [-webkit-touch-callout:none] [text-shadow:1.5px_0_#000,-1.5px_0_#000,0_1.5px_#000,0_-1.5px_#000,1.5px_1.5px_#000,-1.5px_1.5px_#000,1.5px_-1.5px_#000,-1.5px_-1.5px_#000]`}
    >
      <div
        ref={stageRef}
        style={{ "--unit": `min(100cqw / ${SCREEN_WIDTH}, 100cqh / ${SCREEN_HEIGHT})`, "--rows": SCREEN_HEIGHT + MAX_TOP + MAX_BOTTOM } as CSSProperties}
        className="relative h-[min(100cqh,var(--unit)*var(--rows))] w-[calc(var(--unit)*180)] overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          className="block h-auto w-full [image-rendering:pixelated]"
          role="img"
          aria-label="Helicóptero volando entre obstáculos"
        />
        <div className="absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-[env(safe-area-inset-bottom)]">
        {!inMenu && (
          <>
            <p data-testid="score" className="absolute inset-x-0 top-4 text-3xl">
              {score}
            </p>
            <p className="absolute inset-x-0 top-15 text-[10px]">{shipFor(level.fleet, score, startShip).name}</p>
          </>
        )}
        {phase === "menu" && (
          <MenuScreen
            level={level}
            onPlay={() => goTo("ready")}
            onShop={() => goTo("shop")}
            onLevels={() => goTo("levels")}
            onRanking={() => showRanking("menu")}
            extra={
              canInstall
                ? { label: "Instalar", onClick: () => goTo("install") }
                : canFullscreen
                  ? { label: "Ampliar", onClick: toggleFullscreen }
                  : null
            }
          />
        )}
        {phase === "install" && (
          <InstallScreen platform={platform} onInstall={installPrompt ? install : undefined} onDone={() => goTo("menu")} />
        )}
        {phase === "ranking" && (
          <RankingScreen level={level} name={name} onName={() => askName("ranking")} onBack={() => show(rankingFrom)} />
        )}
        {phase === "name" && <NameScreen onSaved={saveName} onBack={() => show(nameFrom)} />}
        {phase === "admin" && <AdminScreen admin={admin} onChange={changeAdmin} onBack={() => goTo("levels")} />}
        {phase === "shop" && (
          <ShopScreen
            admin={admin}
            garage={garage}
            level={level}
            onChooseShip={chooseShip}
            onBuyPowerUp={buy}
            onBack={() => goTo("menu")}
          />
        )}
        {phase === "levels" && <LevelsScreen admin={admin} current={level} onChoose={chooseLevel} onAdmin={() => goTo("admin")} onBack={() => goTo("menu")} />}
        <p className="absolute top-4 left-2 flex items-center gap-1 bg-black p-1.5 text-xs" aria-label={`${garage.coins} monedas`}>
          <CoinIcon />
          {garage.coins}
          {double && <span className="text-[#f8b800]">x2</span>}
        </p>
        {!inMenu && clearLeft > 0 && (
          <p className="absolute top-20 left-1/2 w-max -translate-x-1/2 bg-black p-1.5 text-[10px] text-[#58f8d8]">Sin edificios {clearLeft}</p>
        )}
        {!inMenu && notice && (
          <p role="status" className="absolute top-32 left-1/2 w-max max-w-[92%] -translate-x-1/2 border-4 border-[#f8b800] bg-black p-3 text-[10px] leading-5 text-[#f8b800]">
            {notice}
          </p>
        )}
        {(phase === "ready" || phase === "playing") && clearLeft === 0 && garage.stock.clear > 0 && (
          <PixelButton
            aria-label={`Quitar edificios (tienes ${garage.stock.clear})`}
            onClick={(event) => {
              removeTowers();
              if (event.detail > 0) event.currentTarget.blur();
            }}
            className="absolute bottom-3 left-3 flex min-h-12 items-center gap-1 border-2 px-2"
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
              {admin ? (
                <p className="text-[8px] leading-4 text-[#58f8d8]">Modo administrador: no cuenta para el ranking</p>
              ) : (
                best > 0 && (
                  <p role="status" className="text-[8px] leading-4 text-[#58f8d8] [overflow-wrap:anywhere]">
                    Récord: {best}
                    {name && <><br />{record === "sent" ? `En el ranking como ${name}` : record === "sending" ? "Guardando…" : "Sin conexión: se guardará más tarde"}</>}
                  </p>
                )
              )}
              <p className="text-[10px] leading-5">Toca para volver a jugar</p>
              {garage.stock.life > 0 && (
                <PixelButton onClick={continueWithLife} className="flex items-center justify-center gap-2">
                  <PowerIcon id="life" className="size-4" /> Usar vida ({garage.stock.life})
                </PixelButton>
              )}
              {!name && !admin && best > 0 ? (
                <PixelButton onClick={() => askName("over")}>Guardar récord</PixelButton>
              ) : (
                <PixelButton onClick={() => showRanking("over")}>Ranking</PixelButton>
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
      </div>
      <Splash />
    </main>
  );
}
