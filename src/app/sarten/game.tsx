"use client";

import { ChevronLeft, ChevronRight, Download, Languages, Maximize, Volume2, VolumeX } from "lucide-react";
import { Jersey_15 } from "next/font/google";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ComponentProps, type CSSProperties, type FormEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { type Duel, DUEL_SECONDS } from "@/shared/games/duels";
import { Leaderboard } from "@/shared/games/leaderboard";
import { cn } from "@/shared/lib/cn";
import { DuelList, RivalPicker } from "./duel-screens";
import { type ActiveDuel, answerTo, compare, countNews, fetchDuel, fetchDuels, flushDuels, markSeen, newChallenge, queueRun } from "./duels";
import { drawBreakfast } from "./breakfast";
import { CoinIcon } from "./coin-icon";
import { earnCoins, readCoins } from "./coins";
import { ColorGuide } from "./color-guide";
import { type Cookware, cookwares, readOwned, readSelected, takeCookware } from "./cookware";
import { drawCoinGain, diner, drawGame, drawSprinkle, layoutFor, type Margin, panAt, SCREEN_HEIGHT, SCREEN_WIDTH } from "./draw";
import { type Recipe, recipes } from "./eggs";
import { act, canRevive, createDuelWorld, createEndlessWorld, createWorld, LEAVE_SECONDS, mostCooked, revive, scoreAt, STEP, step, type Verdict, type World } from "./engine";
import { type InstallPrompt, isInstalled, type Platform, platformOf } from "./install";
import { duelTempo, endlessTempo, LAST_LEVEL, levelConfig, newsFor, readUnlocked, unlockAfter } from "./levels";
import { drawLoft, loft, prepareLoft } from "./loft";
import { buyPower, EMPTY_STOCK, type Power, readSeasoned, readStock, saveSeasoned, SEASONED_EGGS, spendPower } from "./powers";
import { NAME_LENGTH, nameAsked, readName, saveName, sendRecord, shouldAskName } from "./player";
import { PowerIcon, Shop } from "./shop";
import { Splash } from "./splash";
import { createSound, type Sound } from "./sound";
import { type Lang, newsText, readLang, saveLang, texts } from "./texts";

const pixelFont = Jersey_15({ weight: "400", subsets: ["latin"] });

const MUTED_KEY = "sarten:muted";
const INVITED_KEY = "sarten:invitado";
const BEST_KEYS = { levels: "sarten:record-huevos", endless: "sarten:record-infinito" } as const;
type Mode = keyof typeof BEST_KEYS;
/** Cada modo tiene su ranking. */
const RANKINGS = { levels: "sarten", endless: "sarten-infinito" } as const;

type Phase = "menu" | "duels" | "rivals" | "duelEnd" | "name" | "install" | "ranking" | "shop" | "levels" | "help" | "guide" | "intro" | "playing" | "won" | "over";

const VERDICT_COLORS: Record<Verdict, string> = {
  raw: "text-[#b4e4f8]",
  good: "text-[#fff8e4]",
  perfect: "text-[#f8d048]",
  burnt: "text-[#ff9c80]",
};

const OUTLINE = "[text-shadow:2px_0_#3a2030,-2px_0_#3a2030,0_2px_#3a2030,0_-2px_#3a2030,1px_1px_#3a2030,-1px_1px_#3a2030,1px_-1px_#3a2030,-1px_-1px_#3a2030]";

/** Silueta de huevo hecha a escalones, como los dibujos. */
const EGG_CLIP =
  "[clip-path:polygon(35%_0,65%_0,65%_6%,78%_6%,78%_18%,88%_18%,88%_34%,96%_34%,96%_74%,88%_74%,88%_88%,74%_88%,74%_100%,26%_100%,26%_88%,12%_88%,12%_74%,4%_74%,4%_34%,12%_34%,12%_18%,22%_18%,22%_6%,35%_6%)]";

/** Hojas del recetario: papel rayado en celeste. */
const NOTEBOOK =
  "absolute inset-0 isolate mx-auto flex max-w-md flex-col justify-between gap-2 px-3 pt-4 pb-3 short:right-auto short:left-[calc(50%-min(45vw,20rem))] short:w-[min(90vw,40rem)] short:max-w-none short:pt-2 short:pb-2 before:fixed before:inset-0 before:-z-10 before:bg-(color:--paper) before:bg-[repeating-linear-gradient(#0000_0_22px,var(--rule)_22px_24px)]";

const PAPER_TITLE =
  "absolute top-0 left-[28.9%] grid h-[14.8%] w-[47.8%] place-content-center text-[calc(var(--u)*21.6)] leading-[0.8] text-(color:--accent)";
const MENU = "absolute inset-x-0 bottom-3 mx-auto grid max-w-md gap-1.5 px-6 short:right-auto short:left-[calc(50%-min(26vw,13rem))] short:w-[min(52vw,26rem)] short:px-0";
/** Pestaña al otro modo; en horizontal se pone al lado del menú, donde sobra sitio. */
const MODE_SWITCH =
  "flex min-h-11 w-max items-center gap-1 border-2 border-(color:--ink) bg-(color:--sky) px-2 text-xl hover:bg-(color:--sky-strong) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2858a0] landscape:absolute landscape:bottom-0";

/** Colores de botones y papeles en cada modo, a juego con su cocina. */
const THEMES = {
  levels: {
    "--ink": "#3a2030", "--paper": "#fff8e4", "--rule": "#c4e8f8", "--accent": "#d8402c", "--accent-strong": "#b83020",
    "--gold": "#f8c84c", "--gold-soft": "#fce08c", "--sky": "#b4e4f8", "--sky-strong": "#8cd4f0", "--slate": "#3c6470",
  },
  endless: {
    "--ink": "#2b211b", "--paper": "#f6efe3", "--rule": "#e2d5c0", "--accent": "#9c4a2c", "--accent-strong": "#7e3a22",
    "--gold": "#cfa968", "--gold-soft": "#e8d4ac", "--sky": "#c6ceac", "--sky-strong": "#b0bb90", "--slate": "#5e5145",
  },
} as Record<Mode, CSSProperties>;

/** Página del menú. `--slide` va de 0 (niveles) a 1 (infinito) y la mueve junto con el dibujo. */
function MenuPage({ of, at, active, children }: { of: Mode; at: number; active: boolean; children: React.ReactNode }) {
  return (
    <div inert={!active} className="absolute inset-0 text-(color:--ink)" style={{ ...THEMES[of], transform: `translateX(calc((${at} - var(--slide, 0)) * var(--page, 100vw)))` }}>
      {children}
    </div>
  );
}

function GameButton({ className, main = false, ...props }: ComponentProps<"button"> & { main?: boolean }) {
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "min-h-11 border-2 border-b-[6px] border-(color:--ink) px-3 text-2xl active:border-b-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2858a0]",
        main ? "bg-(color:--accent) text-(color:--paper) hover:bg-(color:--accent-strong)" : "bg-(color:--paper) hover:bg-(color:--gold-soft)",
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
  coins: world.coins,
  seasoned: world.seasoned,
  autoServe: world.autoServe,
  recipe: world.pans[0].recipe.id,
  stage: world.pans[0].stage,
  clock: world.clock === null ? null : Math.ceil(world.clock),
  /** Lo que llevaba el rival a estas alturas. */
  rival: world.rival && world.clock !== null ? scoreAt(world.rival, DUEL_SECONDS - world.clock) : null,
  news: world.newsFor > 0 ? world.news : null,
  canRevive: canRevive(world),
  verdicts: world.pans.map((pan) => (pan.phase === "acting" || pan.phase === "leaving" ? pan.verdict : null)),
});

/** Cuánto se oye freír, según las sartenes al fuego y lo fuerte que esté cada una. */
function fryingLevel(world: World) {
  const heat = world.pans.reduce((sum, pan) => sum + (pan.phase === "cooking" ? pan.flame * (0.6 + pan.cooked * 0.4) : 0), 0);
  return heat > 0 ? Math.min(1, 0.4 + heat * 0.08) : 0;
}

/** El modo infinito y los retos se juegan en la cocina del chef. */
const isLoft = (world: World) => world.endless || world.clock !== null;

/** Pulso del jazz, o `undefined` para la tonada de los niveles. */
function tempoOf(world: World) {
  if (world.clock !== null) return duelTempo(world.clock, DUEL_SECONDS);
  return world.endless ? endlessTempo(world.served) : undefined;
}

const readBest = (mode: Mode) => Number(localStorage.getItem(BEST_KEYS[mode])) || 0;

export function Game() {
  const [mode, setMode] = useState<Mode>("levels");
  const modeRef = useRef(mode);
  modeRef.current = mode;
  /** Posición del menú entre los dos modos, de 0 a 1. */
  const slideRef = useRef(0);
  const swipe = useRef({ id: -1, x: 0, y: 0, from: 0, moving: false });
  const rootRef = useRef<HTMLDivElement>(null);
  const marginRef = useRef<Margin>({ x: 0, y: 0 });
  /** Pantalla a la que vuelve el ranking. */
  const [rankingFrom, setRankingFrom] = useState<"menu" | "over" | "won">("menu");
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [platform, setPlatform] = useState<Platform>("other");
  const [canInstall, setCanInstall] = useState(false);
  const installPrompt = useRef<InstallPrompt | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef(createWorld());
  /** Cuándo cae en el plato el último huevo servido. */
  const coinAt = useRef(Number.NEGATIVE_INFINITY);
  const coinGain = useRef(1);
  const sprinkledAt = useRef(Number.NEGATIVE_INFINITY);
  const platedRef = useRef<Recipe | null>(null);
  const phaseRef = useRef<Phase>("menu");
  const soundRef = useRef<Sound | null>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [level, setLevel] = useState(1);
  const [unlocked, setUnlocked] = useState(1);
  const [hud, setHud] = useState(() => readHud(createWorld()));
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState({ levels: 0, endless: 0 });
  const [coins, setCoins] = useState(0);
  const [cookware, setCookware] = useState(cookwares[0]);
  const [stock, setStock] = useState(EMPTY_STOCK);
  /** Usar el servido automático en la partida que va a empezar. */
  const [wantsAuto, setWantsAuto] = useState(false);
  const [owned, setOwned] = useState<readonly Cookware[]>([cookwares[0]]);
  const [lang, setLang] = useState<Lang>("es");
  const [name, setName] = useState("");
  /** Pantalla a la que se vuelve tras poner el nombre. */
  const [nameFrom, setNameFrom] = useState<Phase>("menu");
  /** Cómo va el envío del récord de cada modo. */
  const [records, setRecords] = useState<Record<Mode, "sending" | "sent" | "unsent">>({ levels: "sending", endless: "sending" });
  /** Reto en juego, y cómo va su envío. */
  const [active, setActive] = useState<ActiveDuel | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [delivery, setDelivery] = useState<"sending" | "sent" | "unsent" | "rejected">("sending");
  const [copied, setCopied] = useState(false);
  /** Aviso sobre un enlace que no se puede jugar. */
  const [linkNote, setLinkNote] = useState("");
  const linkId = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const duels = useQuery({ queryKey: ["duels", name], queryFn: () => fetchDuels(name), enabled: name !== "", staleTime: 60_000 });
  const [duelNews, setDuelNews] = useState(0);
  const t = texts[lang];

  const goTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const refreshShop = useCallback(() => {
    setStock(readStock(localStorage));
    setCookware(readSelected(localStorage));
    setOwned(readOwned(localStorage));
    setCoins(readCoins(localStorage));
  }, []);

  /** La primera vez pide el nombre; después, invita una vez a instalar el juego. */
  const welcome = useCallback(() => {
    if (shouldAskName(localStorage)) return goTo("name");
    if (isInstalled() || platformOf(navigator) === "other" || localStorage.getItem(INVITED_KEY)) return;
    localStorage.setItem(INVITED_KEY, "1");
    goTo("install");
  }, [goTo]);

  const sendBest = useCallback(async (of: Mode) => {
    setRecords((all) => ({ ...all, [of]: "sending" }));
    const sent = await sendRecord(localStorage, RANKINGS[of], readBest(of));
    setRecords((all) => ({ ...all, [of]: sent ? "sent" : "unsent" }));
  }, []);

  /** Abre el reto de un enlace. */
  const openLink = useCallback(async () => {
    const id = linkId.current;
    linkId.current = null;
    if (!id) return;
    goTo("duels");
    const { linkMissing, linkTaken, linkOther, duelsError } = texts[readLang(localStorage)];
    try {
      const duel = await fetchDuel(id);
      const me = readName(localStorage);
      if (phaseRef.current !== "duels" || duel.from.name === me) return;
      if (duel.answer) {
        if (duel.answer.name !== me) setLinkNote(linkTaken);
      } else if (duel.to !== null && duel.to !== me) setLinkNote(linkOther(duel.to));
      else prepareDuel(answerTo(duel));
    } catch (error) {
      setLinkNote(error instanceof Error && "status" in error && error.status === 404 ? linkMissing : duelsError);
    }
    // `prepareDuel` solo usa referencias y estados que no cambian.
  }, [goTo]);

  const sendDuels = useCallback(async () => {
    setDelivery("sending");
    setDelivery(await flushDuels(localStorage));
    void queryClient.invalidateQueries({ queryKey: ["duels"] });
  }, [queryClient]);

  // Novedades de los retos; al mirarlos en su pantalla dejan de avisar.
  useEffect(() => {
    if (!duels.data) return;
    if (phase === "duels") markSeen(localStorage, duels.data);
    setDuelNews(countNews(localStorage, duels.data, name));
  }, [duels.data, name, phase]);

  useEffect(() => {
    const url = new URL(location.href);
    const linked = url.searchParams.get("reto") ?? linkId.current;
    linkId.current = linked;
    if (url.searchParams.has("reto")) {
      url.searchParams.delete("reto");
      history.replaceState(history.state, "", url);
    }
    if (!linked) welcome();
    else if (readName(localStorage)) void openLink();
    else {
      setNameFrom("duels");
      goTo("name");
    }
    void sendDuels();
    setName(readName(localStorage));
    // Récords de antes de tener nombre, o que no pudieron enviarse.
    void sendBest("levels");
    void sendBest("endless");
  }, [welcome, sendBest, openLink, sendDuels, goTo]);

  useEffect(() => {
    setMuted(localStorage.getItem(MUTED_KEY) === "1");
    setBest({ levels: readBest("levels"), endless: readBest("endless") });
    refreshShop();
    setCanFullscreen(document.fullscreenEnabled && !isInstalled());
    setLang(readLang(localStorage));
    setUnlocked(readUnlocked(localStorage));
    const onVisibility = () => (document.hidden ? soundRef.current?.pause() : soundRef.current?.unlock());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [refreshShop]);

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

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    // La cocina se agranda hasta donde quepa entera y el lienzo cubre lo que sobre con piso.
    const observer = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = root;
      const unit = Math.min(clientWidth / SCREEN_WIDTH, clientHeight / SCREEN_HEIGHT);
      const margin = {
        x: Math.ceil(Math.max(0, clientWidth / unit - SCREEN_WIDTH) / 2),
        y: Math.ceil(Math.max(0, clientHeight / unit - SCREEN_HEIGHT) / 2),
      };
      marginRef.current = margin;
      prepareLoft(margin);
      canvas.width = SCREEN_WIDTH + margin.x * 2;
      canvas.height = SCREEN_HEIGHT + margin.y * 2;
      canvas.style.width = `${canvas.width * unit}px`;
      canvas.style.height = `${canvas.height * unit}px`;
      root.style.setProperty("--u", `${unit}px`);
      root.style.setProperty("--page", `${canvas.width * unit}px`);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isInstalled()) return;
    const found = platformOf(navigator);
    setPlatform(found);
    if (found !== "other") setCanInstall(true);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      installPrompt.current = event as InstallPrompt;
      setCanInstall(true);
    };
    const onInstalled = () => {
      installPrompt.current = null;
      setCanInstall(false);
      if (phaseRef.current === "install") goTo("menu");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [goTo]);

  /** Chrome instala con su propio aviso; en los demás se explican los pasos. */
  function install() {
    const prompt = installPrompt.current;
    if (!prompt) return goTo("install");
    installPrompt.current = null;
    prompt.prompt().catch(() => {});
  }

  function toggleFullscreen() {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => {});
  }

  function openRanking(from: "menu" | "over" | "won") {
    setRankingFrom(from);
    goTo("ranking");
  }

  function askName(from: Phase) {
    setNameFrom(from);
    goTo("name");
  }

  function closeName() {
    nameAsked(localStorage);
    if (nameFrom === "duels") {
      // Sin nombre no hay a quién responder.
      if (!readName(localStorage)) goTo("menu");
      else if (linkId.current) void openLink();
      else goTo("duels");
      return;
    }
    goTo(nameFrom);
    if (nameFrom === "menu") welcome();
  }

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = saveName(localStorage, String(new FormData(event.currentTarget).get("name")));
    if (!saved) return;
    setName(saved);
    void sendBest("levels");
    void sendBest("endless");
    closeName();
  }

  function switchLang() {
    const next = lang === "es" ? "en" : "es";
    setLang(next);
    saveLang(localStorage, next);
  }

  /** Prepara un nivel. Al pasar de uno a otro se conservan los puntos. */
  function prepare(next: number, score = 0) {
    setLevel(next);
    openOrder(createWorld(next, score, readSelected(localStorage)));
  }

  function openDuels() {
    setLinkNote("");
    if (!name) return askName("duels");
    void queryClient.invalidateQueries({ queryKey: ["duels"] });
    goTo("duels");
  }

  function prepareDuel(next: ActiveDuel) {
    setActive(next);
    setCopied(false);
    openOrder(createDuelWorld(next.seed, next.duel?.from.moves));
  }

  async function shareDuel(id: string) {
    const url = `${location.origin}/sarten?reto=${id}`;
    if (navigator.share) return navigator.share({ text: t.shareText(name), url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => setCopied(true), () => window.prompt(t.link, url));
  }

  /** Vuelve al menú o a la lista, y deja lista la cocina del modo que se ve detrás. */
  function leaveDuel(next: "menu" | "duels") {
    setActive(null);
    worldRef.current = createWorld();
    if (next === "duels") openDuels();
    else goTo("menu");
  }

  const prepareEndless = () => openOrder(createEndlessWorld(readSelected(localStorage)));

  function openOrder(world: World) {
    worldRef.current = world;
    if (world.clock === null) {
      world.seasoned = readSeasoned(localStorage);
      setActive(null);
    }
    setWantsAuto(false);
    sprinkledAt.current = Number.NEGATIVE_INFINITY;
    platedRef.current = null;
    coinAt.current = Number.NEGATIVE_INFINITY;
    setHud(readHud(worldRef.current));
    goTo("intro");
  }

  function take(chosen: Cookware) {
    if (takeCookware(localStorage, chosen) === "bought") wakeSound().buy();
    refreshShop();
  }

  function buy(power: Power) {
    if (buyPower(localStorage, power)) wakeSound().buy();
    refreshShop();
  }

  function season() {
    const world = worldRef.current;
    if (phaseRef.current !== "playing" || world.status !== "playing" || world.seasoned > 0 || world.clock !== null) return;
    if (!spendPower(localStorage, "condimentos")) return;
    world.seasoned = SEASONED_EGGS;
    saveSeasoned(localStorage, SEASONED_EGGS);
    sprinkledAt.current = performance.now();
    wakeSound().shake();
    refreshShop();
  }

  function continueWithFeather() {
    if (phaseRef.current !== "over" || !canRevive(worldRef.current) || !spendPower(localStorage, "pluma")) return;
    revive(worldRef.current);
    refreshShop();
    start();
  }

  function start() {
    if (wantsAuto && spendPower(localStorage, "auto")) {
      worldRef.current.autoServe = true;
      refreshShop();
    }
    setWantsAuto(false);
    goTo("playing");
    wakeSound().startMusic(tempoOf(worldRef.current));
  }

  /** Guarda las monedas de un huevo recién servido y prepara su "+1" o "+2". */
  const collect = useCallback((earned: number) => {
    if (earned <= 0) return;
    setCoins(earnCoins(localStorage, earned));
    if (worldRef.current.clock === null) saveSeasoned(localStorage, worldRef.current.seasoned);
    coinGain.current = earned;
    coinAt.current = performance.now() + LEAVE_SECONDS * 1000;
    soundRef.current?.coin(LEAVE_SECONDS);
  }, []);

  const cook = useCallback((index: number) => {
    if (phaseRef.current !== "playing") return;
    const world = worldRef.current;
    const pan = world.pans[index];
    const sound = wakeSound();
    const coinsBefore = world.coins;
    const verdict = act(world, index);
    if (!verdict) return;
    collect(world.coins - coinsBefore);
    if (verdict === "perfect") sound.perfect();
    else if (verdict === "good") sound.good();
    else sound.fail(isLoft(world));
    if (pan.phase === "acting" && pan.recipe.id !== "frito") sound.stir();
  }, [wakeSound, collect]);

  function onSwipeStart(event: PointerEvent) {
    swipe.current.moving = false;
    if (phaseRef.current !== "menu" || !event.isPrimary) return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: slideRef.current, moving: false };
  }

  function onSwipeMove(event: PointerEvent) {
    const drag = swipe.current;
    const root = rootRef.current;
    if (!root || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.moving) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      drag.moving = true;
      root.setPointerCapture(event.pointerId);
    }
    slideRef.current = Math.min(1, Math.max(0, drag.from - dx / root.clientWidth));
  }

  /** Al soltar, basta con haber arrastrado un poco para cambiar de modo. */
  function onSwipeEnd(event: PointerEvent) {
    const drag = swipe.current;
    if (drag.id !== event.pointerId) return;
    drag.id = -1;
    const dx = event.clientX - drag.x;
    if (event.type === "pointercancel" || !drag.moving || Math.abs(dx) < 40) return;
    setMode(dx < 0 ? "endless" : "levels");
  }

  /** Arrastrar encima de un botón no lo pulsa. */
  function onClickCapture(event: MouseEvent) {
    if (swipe.current.moving && event.detail > 0) event.stopPropagation();
  }

  function onPointerDown(event: PointerEvent) {
    const box = canvasRef.current?.getBoundingClientRect();
    if (!box) return;
    const margin = marginRef.current;
    const x = ((event.clientX - box.left) / box.width) * (SCREEN_WIDTH + margin.x * 2) - margin.x;
    const y = ((event.clientY - box.top) / box.height) * (SCREEN_HEIGHT + margin.y * 2) - margin.y;
    cook(panAt(worldRef.current.pans.length, x, y));
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (phaseRef.current === "menu") {
        if (event.key === "ArrowRight") setMode("endless");
        else if (event.key === "ArrowLeft") setMode("levels");
        return;
      }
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
    const stillness = window.matchMedia("(prefers-reduced-motion: reduce)");

    function finish(world: World) {
      const sound = soundRef.current;
      sound?.sizzle(0);
      const active = activeRef.current;
      if (world.clock !== null && active) {
        queueRun(localStorage, active, { name: readName(localStorage), score: world.score, moves: world.moves });
        void sendDuels();
        if (active.duel && compare(world.score, active.duel.from.score) === "lost") sound?.over(true);
        else {
          sound?.stopMusic();
          sound?.win();
        }
        goTo("duelEnd");
        return;
      }
      const played: Mode = world.endless ? "endless" : "levels";
      const top = Math.max(world.score, readBest(played));
      localStorage.setItem(BEST_KEYS[played], String(top));
      setBest((all) => ({ ...all, [played]: top }));
      void sendBest(played);
      if (world.status === "won") {
        sound?.stopMusic();
        sound?.win();
        setUnlocked(unlockAfter(localStorage, world.level));
        goTo("won");
      } else {
        sound?.over(world.endless);
        goTo("over");
      }
    }

    function loop(now: number) {
      const world = worldRef.current;
      const playing = phaseRef.current === "playing";
      // Tras una pausa larga (cambiar de pestaña) no se simula todo de golpe.
      const elapsed = Math.min(0.1, Math.max(0, (now - previous) / 1000));
      pending += elapsed;
      previous = now;
      while (pending >= STEP) {
        pending -= STEP;
        if (!playing || world.status !== "playing") continue;
        const landing = world.pans.find((pan) => pan.phase === "leaving" && pan.stage === 1 && (pan.verdict === "good" || pan.verdict === "perfect"));
        const recipe = landing?.recipe ?? null;
        const coinsBefore = world.coins;
        for (const event of step(world)) {
          if (event === "burnt") soundRef.current?.fail(isLoft(world));
          else if (event === "served") soundRef.current?.perfect();
          else soundRef.current?.crack();
        }
        collect(world.coins - coinsBefore);
        if (landing && landing.phase !== "leaving") platedRef.current = recipe;
      }
      if (playing) {
        soundRef.current?.sizzle(fryingLevel(world));
        soundRef.current?.setTempo(tempoOf(world) ?? 0);
        const next = readHud(world);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setHud(next);
        }
        if (world.status !== "playing") finish(world);
      }
      const title = phaseRef.current === "menu" || phaseRef.current === "install" || phaseRef.current === "help" || phaseRef.current === "guide" || phaseRef.current === "levels" || phaseRef.current === "shop";
      if (title) {
        const target = modeRef.current === "endless" ? 1 : 0;
        if (!(swipe.current.moving && swipe.current.id !== -1)) {
          const left = target - slideRef.current;
          slideRef.current = stillness.matches || Math.abs(left) < 0.002 ? target : slideRef.current + left * (1 - Math.exp(-elapsed * 12));
        }
        const slide = slideRef.current;
        const { width } = ctx!.canvas;
        rootRef.current?.style.setProperty("--slide", String(slide));
        if (slide < 1) drawBreakfast(ctx!, marginRef.current, now / 1000, Math.round(-slide * width));
        if (slide > 0) drawLoft(ctx!, marginRef.current, now / 1000, Math.round((1 - slide) * width));
      } else {
        drawGame(ctx!, marginRef.current, world, platedRef.current, now / 1000, isLoft(world) ? loft : diner);
        drawSprinkle(ctx!, world.pans.length, (now - sprinkledAt.current) / 1000);
        drawCoinGain(ctx!, coinGain.current, (now - coinAt.current) / 1000);
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [goTo, collect, sendBest, sendDuels]);

  const config = levelConfig(level);
  const endless = mode === "endless";
  const news = endless ? null : newsFor(level);
  const newRecipe = recipes.find((recipe) => recipe.fromLevel === (endless ? 1 : level));
  const panCount = hud.verdicts.length;
  const inGame = phase === "playing" || phase === "duelEnd" || phase === "won" || phase === "over" || phase === "intro";
  const finished = phase === "won" && level === LAST_LEVEL;

  const inDuel = active !== null && inGame;
  const loftLook = endless || inDuel || phase === "duels" || phase === "rivals";
  const outcome = active?.duel ? compare(hud.score, active.duel.from.score) : null;

  const duelsButton = (className: string) => (
    <button
      type="button"
      aria-label={duelNews > 0 ? t.duelsNew(duelNews) : undefined}
      className={cn(MODE_SWITCH, "relative bg-(color:--gold) hover:bg-(color:--gold-soft)", className)}
      onClick={openDuels}
    >
      {t.duels}
      {duelNews > 0 && (
        <span className="absolute -top-3 -right-2 grid min-w-6 place-items-center border-2 border-(color:--ink) bg-(color:--accent) px-1 text-lg leading-5 text-(color:--paper)">{duelNews}</span>
      )}
    </button>
  );

  const purse = (of: Mode) => (
    <div className="flex items-center justify-between border-2 border-(color:--ink) bg-(color:--gold-soft) px-2 py-1 text-xl leading-none">
      <p className="flex items-center gap-1.5"><CoinIcon className="size-5" /> {t.coins(coins)}</p>
      {best[of] > 0 && <p>{t.best(best[of])}</p>}
    </div>
  );

  /** Al terminar: el récord ya va solo al ranking, salvo que falte el nombre. */
  const ranked = (from: "over" | "won") => {
    const toMenu = <GameButton className="px-1" onClick={() => goTo("menu")}>{t.menu}</GameButton>;
    if (best[mode] <= 0) return toMenu;
    return name ? (
      <>
        <p role="status" className="text-lg leading-5 [overflow-wrap:anywhere]">{records[mode] === "sent" ? t.sent(name) : records[mode] === "sending" ? t.sending : t.unsent}</p>
        <div className="grid grid-cols-2 gap-2">
          <GameButton className="px-1" onClick={() => openRanking(from)}>{t.ranking}</GameButton>
          {toMenu}
        </div>
      </>
    ) : (
      <>
        <GameButton onClick={() => askName(from)}>{t.saveScore}</GameButton>
        {toMenu}
      </>
    );
  };

  return (
    <div
      ref={rootRef}
      style={THEMES[loftLook ? "endless" : "levels"]}
      onPointerDownCapture={onSwipeStart}
      onPointerMove={onSwipeMove}
      onPointerUpCapture={onSwipeEnd}
      onPointerCancel={onSwipeEnd}
      onClickCapture={onClickCapture}
      className="fixed inset-0 grid touch-none place-items-center overflow-hidden overscroll-none bg-(color:--sky) [--u:min(100vw/180,100dvh/280)]"
      onPointerDown={onPointerDown}
      // En móvil el audio solo se desbloquea al levantar el dedo.
      onPointerUp={() => soundRef.current?.unlock()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        className="absolute top-1/2 left-1/2 h-[calc(var(--u)*280)] w-[calc(var(--u)*180)] max-w-none -translate-1/2 [image-rendering:pixelated]"
        role="img"
        aria-label={loftLook ? t.endlessCanvas : t.canvas}
      />
      <main
        lang={lang}
        className={`${pixelFont.className} relative h-[calc(var(--u)*280)] w-[calc(var(--u)*180)] text-center text-(color:--ink) select-none [font-synthesis:none]`}
      >
        {phase === "menu" && (
          <>
            <MenuPage of="levels" at={0} active={mode === "levels"}>
              <h1 className={PAPER_TITLE}>Cook<br />the Egg</h1>
              {/* Se anuncia en el idioma al que cambia. */}
              <GameButton
                lang={lang === "es" ? "en" : "es"}
                className="absolute top-1 left-1 landscape:right-full landscape:left-auto flex items-center gap-1.5 bg-(color:--sky) px-2 text-xl hover:bg-(color:--sky-strong)"
                onClick={switchLang}
              >
                <Languages size={18} aria-hidden="true" /> {lang === "es" ? "English" : "Español"}
              </GameButton>
              <nav className={MENU} aria-label={t.menuLabel}>
                <div className="flex justify-between gap-2">
                  {duelsButton("landscape:absolute landscape:right-full landscape:mr-3")}
                  <button type="button" className={cn(MODE_SWITCH, "landscape:left-full landscape:ml-3")} onClick={() => setMode("endless")}>
                    {t.endless} <ChevronRight size={22} aria-hidden="true" />
                  </button>
                </div>
                {purse("levels")}
                <GameButton main onClick={() => prepare(unlocked)}>{unlocked > 1 ? t.resume(unlocked) : t.start}</GameButton>
                <div className="grid grid-cols-2 gap-1.5 short:grid-cols-3">
                  <GameButton className="bg-(color:--gold) px-1 text-xl hover:bg-(color:--gold-soft)" onClick={() => goTo("shop")}>{t.shop}</GameButton>
                  <GameButton className="px-1 text-xl" onClick={() => goTo("levels")}>{t.levels}</GameButton>
                  <GameButton className="px-1 text-xl" onClick={() => goTo("guide")}>{t.guide}</GameButton>
                  <GameButton className="px-1 text-xl" onClick={() => goTo("help")}>{t.help}</GameButton>
                  <GameButton className={cn("px-1 text-xl", !canFullscreen && !canInstall && "col-span-2")} onClick={() => openRanking("menu")}>{t.ranking}</GameButton>
                  {canInstall && (
                    <GameButton className="flex items-center justify-center gap-1.5 px-1 text-xl" onClick={install}>
                      <Download size={18} aria-hidden="true" /> {t.install}
                    </GameButton>
                  )}
                  {canFullscreen && !canInstall && (
                    <GameButton className="flex items-center justify-center gap-1.5 px-1 text-lg leading-none" onClick={toggleFullscreen}>
                      <Maximize size={16} aria-hidden="true" /> {t.fullscreen}
                    </GameButton>
                  )}
                </div>
              </nav>
            </MenuPage>
            <MenuPage of="endless" at={1} active={mode === "endless"}>
              <h2 className={PAPER_TITLE}>{t.endlessTitle[0]}<br />{t.endlessTitle[1]}</h2>
              <nav className={MENU} aria-label={t.menuLabel}>
                <div className="flex justify-between gap-2">
                  <button type="button" className={cn(MODE_SWITCH, "landscape:right-full landscape:mr-3")} onClick={() => setMode("levels")}>
                    <ChevronLeft size={22} aria-hidden="true" /> {t.levelsMode}
                  </button>
                  {duelsButton("landscape:absolute landscape:left-full landscape:ml-3")}
                </div>
                {purse("endless")}
                <GameButton main onClick={prepareEndless}>{t.playEndless}</GameButton>
                <GameButton className="bg-(color:--gold) hover:bg-(color:--gold-soft)" onClick={() => openRanking("menu")}>{t.ranking}</GameButton>
                <GameButton onClick={() => goTo("shop")}>{t.shop}</GameButton>
              </nav>
            </MenuPage>
          </>
        )}
        {phase === "name" && (
          <Ticket title={t.nameTitle}>
            <form className="grid gap-3" onSubmit={submitName}>
              <p className="text-xl leading-5">{t.nameWhy}</p>
              <input
                name="name"
                aria-label={t.nameLabel}
                placeholder={t.nameLabel}
                defaultValue={name}
                required
                maxLength={NAME_LENGTH}
                autoComplete="nickname"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint="done"
                onPointerDown={(event) => event.stopPropagation()}
                // `select-text`: en iPhone, un campo dentro de algo no seleccionable no deja escribir.
                className="min-h-12 w-full min-w-0 touch-auto border-2 border-(color:--ink) bg-white px-3 text-center text-2xl select-text placeholder:text-(color:--ink)/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2858a0]"
              />
              <GameButton main type="submit">{t.nameSave}</GameButton>
              <GameButton onClick={closeName}>{t.later}</GameButton>
            </form>
          </Ticket>
        )}
        {phase === "ranking" && (
          <div className={NOTEBOOK}>
            <div
              onPointerDown={(event) => event.stopPropagation()}
              className="min-h-0 flex-1 touch-pan-y overflow-y-auto text-left text-xl [--color-accent:var(--accent)] [--color-bg:var(--paper)] [--color-ink:var(--ink)] [--color-line:var(--ink)] [--color-muted:#6c4c58] [--color-panel:#fce8b8] [&_h2]:text-4xl [&_h2]:text-(color:--accent) [&_*]:rounded-none"
            >
              <p>{endless ? t.endless : t.levelsMode}</p>
              <Leaderboard key={mode} game={RANKINGS[mode]} lang={lang} score={null} me={name} />
            </div>
            <div className="flex items-center justify-between gap-2 text-left text-xl leading-5">
              {name && <p className="min-w-0 [overflow-wrap:anywhere]">{t.playingAs} <span className="text-(color:--accent)">{name}</span></p>}
              <GameButton className={cn("text-xl", !name && "w-full")} onClick={() => askName("ranking")}>{name ? t.changeName : t.addName}</GameButton>
            </div>
            <GameButton onClick={() => goTo(rankingFrom)}>{t.back}</GameButton>
          </div>
        )}
        {phase === "duels" && (
          <div className={NOTEBOOK}>
            <h2 className="text-left text-4xl leading-8 text-(color:--accent)">{t.duels}</h2>
            {linkNote && <p role="alert" className="border-2 border-(color:--ink) bg-(color:--gold-soft) px-2 py-1 text-left text-xl leading-5">{linkNote}</p>}
            {copied && <p role="status" className="text-left text-xl leading-5">{t.copied}</p>}
            <DuelList
              t={t}
              me={name}
              duels={duels.data}
              failed={duels.isError}
              onAnswer={(duel: Duel) => prepareDuel(answerTo(duel))}
              onShare={(duel: Duel) => void shareDuel(duel.id)}
            />
            <GameButton main onClick={() => goTo("rivals")}>{t.challenge}</GameButton>
            <GameButton onClick={() => goTo("menu")}>{t.back}</GameButton>
          </div>
        )}
        {phase === "rivals" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-12 text-left text-4xl leading-8 text-(color:--accent)">{t.pickRival}</h2>
            <RivalPicker t={t} me={name} onPick={(rival) => prepareDuel(newChallenge(rival))} />
            <GameButton onClick={() => goTo("duels")}>{t.back}</GameButton>
          </div>
        )}
        {phase === "duelEnd" && active && (
          <Ticket title={outcome ? t.duelOutcome[outcome] : t.timeUp}>
            <p className="text-2xl leading-6 [overflow-wrap:anywhere]">
              {active.duel ? <>{name} <b className="text-(color:--accent)">{hud.score}</b><br />{active.to} <b className="text-(color:--accent)">{active.duel.from.score}</b></> : t.points(hud.score)}
            </p>
            {hud.coins > 0 && <CoinsEarned text={t.coins(hud.coins)} />}
            <p role="status" className="text-lg leading-5 [overflow-wrap:anywhere]">
              {copied ? t.copied : delivery === "sending" ? t.duelSending : delivery === "unsent" ? t.duelUnsent : delivery === "rejected" ? t.duelRejected : active.duel ? t.resultSent : active.to ? t.duelSent(active.to) : t.duelLinkReady}
            </p>
            {active.duel ? (
              <GameButton main onClick={() => prepareDuel(newChallenge(active.to))}>{t.rematch}</GameButton>
            ) : (
              <GameButton main disabled={delivery !== "sent"} className="disabled:opacity-60" onClick={() => void shareDuel(active.id)}>{t.share}</GameButton>
            )}
            <div className="grid grid-cols-2 gap-2">
              <GameButton className="px-1" onClick={() => leaveDuel("duels")}>{t.duels}</GameButton>
              <GameButton className="px-1" onClick={() => leaveDuel("menu")}>{t.menu}</GameButton>
            </div>
          </Ticket>
        )}
        {phase === "shop" && (
          <div className={NOTEBOOK}>
            <h2 className="flex items-center gap-3 text-4xl text-(color:--accent)">
              {t.shop}
              <span className="flex items-center gap-1.5 text-2xl text-(color:--ink)"><CoinIcon className="size-6" /> {t.coins(coins)}</span>
            </h2>
            <Shop t={t} coins={coins} owned={owned} selected={cookware} onTake={take} stock={stock} onBuy={buy} />
            <GameButton onClick={() => goTo("menu")}>{t.back}</GameButton>
          </div>
        )}
        {phase === "levels" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-(color:--accent)">{t.pickEgg}</h2>
            <ul className="grid flex-1 grid-cols-5 content-center gap-x-1 gap-y-2 short:grid-cols-10 border-2 border-(color:--ink) bg-[#a8b4b0] p-1.5">
              {Array.from({ length: LAST_LEVEL }, (_, i) => i + 1).map((n) => {
                const locked = n > unlocked;
                return (
                  <li key={n} className="bg-[#8c9894] p-0.5">
                    <button
                      type="button"
                      disabled={locked}
                      aria-label={locked ? t.locked(n) : t.level(n)}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => prepare(n)}
                      className={cn(
                        "mx-auto grid h-15 w-12 max-w-full place-items-center text-3xl focus-visible:bg-[#f8b800] focus-visible:outline-none",
                        EGG_CLIP,
                        locked ? "bg-[#74807c] text-[#d0d8d4]" : n === unlocked ? "bg-(color:--gold)" : "bg-[#fcf0d4] hover:bg-(color:--gold)",
                      )}
                    >
                      {n}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="bg-(color:--paper) text-xl short:hidden">{t.morePans}</p>
            <GameButton onClick={() => goTo("menu")}>{t.back}</GameButton>
          </div>
        )}
        {phase === "guide" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-(color:--accent)">{t.guide}</h2>
            <ul className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-1 overflow-y-auto">
              {recipes.map((recipe) => (
                <li key={recipe.id} className="grid gap-1 text-2xl leading-none ">
                  <span>
                    {t.recipes[recipe.id].name}
                    {recipe.fromLevel > 1 && <span className="text-lg "> {t.fromLevel(recipe.fromLevel)}</span>}
                  </span>
                  <ColorGuide recipe={recipe} t={t} />
                </li>
              ))}
            </ul>
            <p className="bg-(color:--paper) text-xl leading-5">{t.guideTip}</p>
            <GameButton onClick={() => goTo("menu")}>{t.back}</GameButton>
          </div>
        )}
        {phase === "help" && (
          <div className={NOTEBOOK}>
            <h2 className="pr-10 text-4xl text-(color:--accent)">{t.help}</h2>
            <div className="grid min-h-0 flex-1 touch-pan-y content-evenly gap-2 overflow-y-auto text-left text-xl leading-5">
              {t.helpLines.map((line) => <p key={line}>{line}</p>)}
            </div>
            <GameButton onClick={() => goTo("menu")}>{t.back}</GameButton>
          </div>
        )}
        {inGame && (
          <>
            {!inDuel && <p className="sr-only" role="status">{endless ? t.stars(hud.lives) : t.feathers(hud.lives)}</p>}
            <div className="absolute top-0 left-[32.2%] grid h-[14.8%] w-[41.1%] place-content-center leading-none">
              <p className={cn("text-[calc(var(--u)*10.8)]", inDuel && hud.clock !== null && hud.clock <= 10 && "text-(color:--accent)")}>{inDuel ? t.seconds(hud.clock ?? 0) : endless ? t.endless : t.level(level)}</p>
              <p data-testid="score" className="text-[calc(var(--u)*19.8)] leading-[0.75] text-(color:--accent)">{hud.score}</p>
              {inDuel && hud.rival !== null ? (
                <p className="flex max-w-[calc(var(--u)*70)] justify-center gap-[calc(var(--u)*3)] text-[calc(var(--u)*10.8)]">
                  <span className="truncate">{active.to}</span> <span data-testid="rival">{hud.rival}</span>
                </p>
              ) : (
                <p className="text-[calc(var(--u)*10.8)]">{endless || inDuel ? hud.served : `${hud.served}/${config.goal}`} {t.eggs}</p>
              )}
            </div>
            <div className="absolute top-[90.4%] left-[5.6%] grid h-[7.5%] w-[33.3%] content-center pl-[1.5%] text-left text-[calc(var(--u)*10.1)] leading-none">
              {panCount === 1 ? (
                <p className="whitespace-nowrap">
                  {t.recipes[hud.recipe].name}
                  <b className="block text-[calc(var(--u)*11.9)] leading-[0.9] whitespace-nowrap text-(color:--accent)">{hud.stage === 0 ? t.recipes[hud.recipe].action : hud.autoServe ? t.selfServe : t.serve}</b>
                </p>
              ) : (
                <p className="leading-[0.95]">{t.waitColor[0]}<br />{t.waitColor[1]}</p>
              )}
            </div>
          </>
        )}
        {inGame && (
          <p
            role="img"
            aria-label={t.coins(coins)}
            data-testid="coins"
            className={`absolute top-[90.4%] left-[56%] flex h-[7.5%] items-center gap-[calc(var(--u)*1.8)] text-[calc(var(--u)*13.5)] leading-none text-[#f8d048] ${OUTLINE}`}
          >
            <CoinIcon className="size-[calc(var(--u)*12.6)]" />
            {coins}
          </p>
        )}
        {phase === "playing" && !inDuel && (hud.seasoned > 0 || stock.condimentos > 0) && (
          <button
            type="button"
            aria-label={hud.seasoned > 0 ? t.seasonedLeft(hud.seasoned) : t.season(stock.condimentos)}
            disabled={hud.seasoned > 0}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              season();
              if (event.detail > 0) event.currentTarget.blur();
            }}
            className={cn(
              "absolute bottom-[1.2%] left-[40.5%] short:left-full short:ml-3 grid size-11 place-items-center border-2 border-(color:--ink) leading-none",
              hud.seasoned > 0 ? "bg-(color:--accent) text-(color:--paper)" : "bg-(color:--gold) hover:bg-(color:--gold-soft)",
            )}
          >
            {hud.seasoned > 0 ? (
              <span className="text-xl leading-[0.8]">x2<br /><span className="text-base leading-none">{hud.seasoned}</span></span>
            ) : (
              <>
                <PowerIcon id="condimentos" className="size-9" />
                <span className="absolute -top-2 -right-2 grid min-w-5 place-items-center border-2 border-(color:--ink) bg-(color:--paper) px-0.5 text-base leading-none">{stock.condimentos}</span>
              </>
            )}
          </button>
        )}
        {phase === "playing" &&
          layoutFor(panCount).map((spot, i) => {
            const verdict = hud.verdicts[i];
            if (!verdict) return null;
            return (
              <p
                key={i}
                style={{ left: `${(spot.x / SCREEN_WIDTH) * 100}%`, top: `${((spot.y - spot.r * 0.75) / SCREEN_HEIGHT) * 100}%` }}
                className={cn(
                  "absolute w-max -translate-x-1/2 -translate-y-1/2 leading-none ",
                  OUTLINE,
                  panCount === 1 ? "text-[calc(var(--u)*19.8)]" : "text-[calc(var(--u)*13.5)]",
                  VERDICT_COLORS[verdict],
                )}
              >
                {t.verdicts[verdict]}
                {verdict === "perfect" && hud.streak > 1 && <span className="mt-1 block text-[calc(var(--u)*10.8)]">{t.streak(hud.streak)}</span>}
              </p>
            );
          })}
        {phase === "playing" && hud.news && (
          <p role="status" className="absolute top-[15.5%] left-1/2 z-1 w-max -translate-x-1/2 border-2 border-(color:--ink) bg-(color:--accent) px-3 py-1 text-2xl leading-none text-(color:--paper)">
            {newsText(t, hud.news)}
          </p>
        )}
        {phase === "install" && (
          <Ticket title={t.installTitle}>
            <img src="/sarten/icon.png" alt="" className="mx-auto size-20 rounded-2xl border-2 border-(color:--ink) [image-rendering:pixelated]" />
            <p className="text-xl leading-5">{t.installWhy}</p>
            <ol className="grid gap-1.5 text-left text-xl leading-5">
              {(platform === "ios" ? t.installIos : t.installAndroid).map((line, i) => (
                <li key={line} className="flex items-center gap-2">
                  <span className="grid size-7 shrink-0 place-items-center bg-(color:--gold)">{i + 1}</span> {line}
                </li>
              ))}
            </ol>
            <GameButton onClick={() => goTo("menu")}>{t.later}</GameButton>
          </Ticket>
        )}
        {phase === "intro" && active && (
          <Ticket title={active.to ? t.versus(active.to) : t.versusAnyone}>
            <p className="text-2xl leading-6">{t.duelRules[0]}</p>
            <p className="text-xl leading-5">{t.duelRules[1]}<br />{t.duelFair}</p>
            <GameButton main onClick={start}>{t.cook}</GameButton>
            <GameButton onClick={() => leaveDuel("duels")}>{t.back}</GameButton>
          </Ticket>
        )}
        {phase === "intro" && !active && (
          <Ticket title={endless ? t.endless : t.order(level)}>
            <p className="text-2xl leading-6">
              {endless ? t.endlessLines[0] : `${config.goal} ${t.eggs}`}<br />
              {endless ? t.endlessLines[1] : t.pans(config.pans)}
            </p>
            {news && <p className="text-2xl leading-5 text-(color:--accent)">{newsText(t, news)}</p>}
            {newRecipe && (
              <>
                <ColorGuide recipe={newRecipe} t={t} />
                <p className="text-xl leading-5">{t.introTip}</p>
              </>
            )}
            {!endless && stock.auto > 0 && (
              <GameButton
                aria-pressed={wantsAuto}
                className={cn("flex items-center gap-2 px-2 text-left text-xl leading-none", wantsAuto && "bg-(color:--gold)")}
                onClick={() => setWantsAuto(!wantsAuto)}
              >
                <PowerIcon id="auto" className="size-8" />
                <span className="flex-1">{t.powers.auto.name} ({stock.auto})</span>
                <span aria-hidden="true" className="grid size-6 place-items-center border-2 border-(color:--ink) bg-(color:--paper)">{wantsAuto && <span className="size-3 bg-(color:--accent)" />}</span>
              </GameButton>
            )}
            <GameButton main onClick={start}>{t.cook}</GameButton>
          </Ticket>
        )}
        {phase === "won" && (
          <Ticket title={finished ? t.finished : t.won}>
            <p className="text-2xl leading-6">
              {finished ? t.finishedDetail : t.wonLevel(level)}<br />
              {t.points(hud.score)}
            </p>
            <CoinsEarned text={t.coins(hud.coins)} />
            {!finished && <GameButton main onClick={() => prepare(level + 1, hud.score)}>{t.next}</GameButton>}
            {finished ? ranked("won") : <GameButton onClick={() => goTo("menu")}>{t.menu}</GameButton>}
          </Ticket>
        )}
        {phase === "over" && (
          <Ticket title={endless ? t.endlessOver : t.over}>
            <p className="text-2xl leading-6">
              {endless ? t.endlessOverDetail : t.overDetail}<br />
              {t.best(best[mode])}
            </p>
            {hud.coins > 0 && <CoinsEarned text={t.coins(hud.coins)} />}
            {hud.canRevive && stock.pluma > 0 && (
              <GameButton className="flex items-center justify-center gap-1 bg-(color:--gold) px-1 text-xl hover:bg-(color:--gold-soft)" onClick={continueWithFeather}>
                <PowerIcon id="pluma" className="size-8" /> {t.useFeather(stock.pluma)}
              </GameButton>
            )}
            <GameButton main onClick={endless ? prepareEndless : () => prepare(level)}>{t.retry}</GameButton>
            {ranked("over")}
          </Ticket>
        )}
        <button
          type="button"
          aria-label={muted ? t.unmute : t.mute}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            toggleMuted();
            // Con ratón o dedo, suelta el foco para que espacio siga jugando.
            if (event.detail > 0) event.currentTarget.blur();
          }}
          className="absolute top-1 right-1 z-2 grid size-11 short:fixed short:right-[max(0.25rem,env(safe-area-inset-right))] place-items-center border-2 border-(color:--ink) bg-(color:--gold)"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </main>
      <Splash />
    </div>
  );
}

function CoinsEarned({ text }: { text: string }) {
  return (
    <p className="flex items-center justify-center gap-1.5 text-2xl leading-none">
      <CoinIcon className="size-6" /> +{text}
    </p>
  );
}

/** Comanda de papel con el borde de abajo rasgado. */
function Ticket({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 isolate grid grid-cols-[100%] place-items-center before:fixed before:inset-0 before:-z-10 before:bg-(color:--ink)/45">
      <div className="grid max-h-dvh w-[min(84%,24rem)] touch-pan-y gap-3 overflow-y-auto landscape:w-[min(92vw,26rem)] landscape:gap-2 bg-(color:--paper) px-4 pt-4 pb-7 [clip-path:polygon(0_0,100%_0,100%_calc(100%-10px),95%_100%,90%_calc(100%-10px),85%_100%,80%_calc(100%-10px),75%_100%,70%_calc(100%-10px),65%_100%,60%_calc(100%-10px),55%_100%,50%_calc(100%-10px),45%_100%,40%_calc(100%-10px),35%_100%,30%_calc(100%-10px),25%_100%,20%_calc(100%-10px),15%_100%,10%_calc(100%-10px),5%_100%,0_calc(100%-10px))]">
        <h2 className="border-b-2 border-dashed border-(color:--ink) pb-2 text-4xl leading-8 ">{title}</h2>
        {children}
      </div>
    </div>
  );
}
