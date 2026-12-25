import { DUEL_SECONDS, type Moves } from "@/shared/games/duels";
import { COINS_PER_EGG } from "./coins";
import { type Cookware, cookwares } from "./cookware";
import { type Recipe, recipes } from "./eggs";
import { endlessConfig, endlessNews, type Level, levelConfig, type News } from "./levels";

/** Reglas del juego, sin dibujo ni navegador. Tiempos en segundos; la cocción va de 0 (crudo) a 1 (quemado). */
export const STEP = 1 / 120;
export const LIVES = 3;
export const ENTER_SECONDS = 0.45;
export const ACTION_SECONDS = 0.8;
export const LEAVE_SECONDS = 0.65;
/** Las sartenes no empiezan todas a la vez. */
const STAGGER_SECONDS = 1.3;
/** Lo que dura en pantalla cada novedad del modo infinito. */
const NEWS_SECONDS = 3;

const FLAME_SPEED = { 1: 0.75, 2: 1, 3: 1.3 } as const;
export type Flame = keyof typeof FLAME_SPEED;

export type Verdict = "raw" | "good" | "perfect" | "burnt";
export type PanPhase = "entering" | "cooking" | "acting" | "leaving";

export type Pan = {
  recipe: Recipe;
  /** 0 antes de voltear, revolver o doblar; 1 después. */
  stage: 0 | 1;
  cooked: number;
  phase: PanPhase;
  /** Segundos en la fase actual. Negativo: aún no llega el huevo. */
  phaseTime: number;
  flame: Flame;
  /** Segundos hasta que cambie el fuego. */
  flameFor: number;
  /** Cómo salió el último toque. */
  verdict: Verdict | null;
};

export type World = {
  level: number;
  /** Modo infinito: se juega hasta quedarse sin plumas. */
  endless: boolean;
  /** Novedad del modo infinito que se está anunciando. */
  news: News | null;
  newsFor: number;
  /** Ya se usó una pluma extra en esta partida. */
  revived: boolean;
  config: Level;
  cookware: Cookware;
  pans: Pan[];
  score: number;
  lives: number;
  /** Perfectos seguidos. */
  streak: number;
  served: number;
  /** Monedas ganadas en este nivel. */
  coins: number;
  /** Huevos condimentados que quedan: dan doble moneda. */
  seasoned: number;
  /** Los huevos se sirven solos en el punto perfecto. */
  autoServe: boolean;
  /** Segundos que quedan en un reto, o `null` fuera de los retos. */
  clock: number | null;
  /** Receta del próximo huevo de cada sartén en un reto: la misma para los dos rivales, vayan al ritmo que vayan. */
  deal: ((pan: number) => Recipe) | null;
  /** Cómo fue subiendo el marcador en un reto, y cómo le fue al rival si ya jugó. */
  moves: Moves;
  rival: Moves | null;
  status: "playing" | "won" | "lost" | "timeup";
};

const pick = <T>(items: readonly T[], random: () => number) => items[Math.min(Math.floor(random() * items.length), items.length - 1)];

function createPans({ pans, recipes }: Level, random: () => number): Pan[] {
  return Array.from({ length: pans }, (_, i) => ({
    // El primer huevo es siempre de la receta más nueva.
    recipe: i === 0 ? recipes[recipes.length - 1] : pick(recipes, random),
    stage: 0,
    cooked: 0,
    phase: "entering",
    phaseTime: -i * STAGGER_SECONDS,
    flame: 2,
    flameFor: 4 + random() * 3,
    verdict: null,
  }));
}

export function createWorld(level = 1, score = 0, cookware = cookwares[0], random: () => number = Math.random): World {
  const config = levelConfig(level);
  return {
    level,
    endless: false,
    news: null,
    newsFor: 0,
    revived: false,
    config,
    cookware,
    pans: createPans(config, random),
    score,
    lives: LIVES,
    streak: 0,
    served: 0,
    coins: 0,
    seasoned: 0,
    autoServe: false,
    clock: null,
    deal: null,
    moves: [],
    rival: null,
    status: "playing",
  };
}

export function createEndlessWorld(cookware = cookwares[0], random: () => number = Math.random): World {
  return { ...createWorld(1, 0, cookware, random), endless: true, config: endlessConfig(0) };
}

/** Azar repetible: la misma semilla da siempre la misma serie. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Un reto: contrarreloj, sin poderes ni vidas y con la sartén de hierro, para que sea igual para los dos. */
export function createDuelWorld(seed: number, rival: Moves | null = null): World {
  const config: Level = { ...levelConfig(8), pans: 2, goal: Number.POSITIVE_INFINITY, seconds: 4.4, recipes: [...recipes], flamesChange: false };
  const randoms = Array.from({ length: config.pans }, (_, i) => seeded(seed + i * 7919));
  const deal = (pan: number) => pick(config.recipes, randoms[pan]);
  const pans = createPans(config, () => 0.5).map((pan, i) => ({ ...pan, recipe: deal(i) }));
  return { ...createWorld(), config, pans, deal, rival, clock: DUEL_SECONDS, lives: Number.POSITIVE_INFINITY };
}

/** Puntos que llevaba alguien a esa altura de su reto. */
export const scoreAt = (moves: Moves, seconds: number) => moves.findLast(([at]) => at <= seconds * 10)?.[1] ?? 0;

/** En el modo infinito, una sola pluma extra por partida: el ranking no se compra. */
export const canRevive = (world: World) => world.status === "lost" && !(world.endless && world.revived);

/** Sigue el nivel tras quedarse sin plumas: una pluma, lo ya servido y huevos nuevos. */
export function revive(world: World, random: () => number = Math.random) {
  world.lives = 1;
  world.revived = true;
  world.status = "playing";
  world.pans = createPans(world.config, random);
}

export function judge(cooked: number, { good, perfect }: Level): Verdict {
  if (cooked < good[0]) return "raw";
  if (cooked > good[1]) return "burnt";
  return cooked >= perfect[0] && cooked <= perfect[1] ? "perfect" : "good";
}

export const isFailure = (verdict: Verdict | null) => verdict === "raw" || verdict === "burnt";

/** Un perfecto vale 2, y cada perfecto seguido suma 1 más, hasta 5. */
export const pointsFor = (verdict: Verdict, streak: number) =>
  verdict === "perfect" ? Math.min(5, 1 + streak) : verdict === "good" ? 1 : 0;

/** Avance por segundo. La sartén acelera hasta el punto perfecto y luego lo alarga; después, todo va a ritmo normal. */
function cookingRate({ config, cookware }: World, pan: Pan) {
  const base = FLAME_SPEED[pan.flame] / config.seconds;
  if (pan.cooked < config.perfect[0]) return base * cookware.speed;
  return pan.cooked <= config.perfect[1] ? base / cookware.hold : base;
}

/** El nivel ya está decidido y solo falta que termine la última animación. */
const decided = (world: World) => world.lives <= 0 || world.served >= world.config.goal;

function enter(pan: Pan, phase: PanPhase) {
  pan.phase = phase;
  pan.phaseTime = 0;
}

function resolve(world: World, pan: Pan, verdict: Verdict) {
  pan.verdict = verdict;
  if (isFailure(verdict)) {
    world.streak = 0;
    world.lives -= 1;
    enter(pan, "leaving");
    return;
  }
  world.streak = verdict === "perfect" ? world.streak + 1 : 0;
  world.score += pointsFor(verdict, world.streak);
  if (world.clock !== null) world.moves.push([Math.round((DUEL_SECONDS - world.clock) * 10), world.score]);
  if (pan.stage === 0) {
    enter(pan, "acting");
  } else {
    world.served += 1;
    world.coins += COINS_PER_EGG * (world.seasoned > 0 ? 2 : 1);
    world.seasoned = Math.max(0, world.seasoned - 1);
    enter(pan, "leaving");
    if (world.endless) {
      world.config = endlessConfig(world.served);
      const news = endlessNews(world.served);
      if (news) {
        world.news = news;
        world.newsFor = NEWS_SECONDS;
      }
    }
  }
}

/** Voltea, revuelve, dobla o sirve. Devuelve el resultado, o `null` si no había nada que hacer. */
export function act(world: World, index: number): Verdict | null {
  const pan = world.pans[index];
  if (world.status !== "playing" || decided(world) || pan?.phase !== "cooking") return null;
  const verdict = judge(pan.cooked, world.config);
  resolve(world, pan, verdict);
  return verdict;
}

/** La sartén que más urge, para jugar con una sola tecla. */
export function mostCooked(world: World) {
  let best = 0;
  let cooked = -1;
  world.pans.forEach((pan, i) => {
    if (pan.phase === "cooking" && pan.cooked > cooked) {
      best = i;
      cooked = pan.cooked;
    }
  });
  return best;
}

export type StepEvent = "cracked" | "burnt" | "served";

function stepPan(world: World, index: number, random: () => number): StepEvent | null {
  const pan = world.pans[index];
  // Con el nivel decidido, lo demás se queda quieto: nada se quema a última hora.
  if (decided(world) && pan.phase === "cooking") return null;
  pan.phaseTime += STEP;

  if (pan.phase === "cooking") {
    pan.flameFor -= STEP;
    if (world.config.flamesChange && pan.flameFor <= 0) {
      pan.flame = pick(([1, 2, 3] as const).filter((flame) => flame !== pan.flame), random);
      pan.flameFor = 3 + random() * 3;
    }
    pan.cooked = Math.min(1, pan.cooked + cookingRate(world, pan) * STEP);
    if (world.autoServe && pan.stage === 1 && judge(pan.cooked, world.config) === "perfect") {
      resolve(world, pan, "perfect");
      return "served";
    }
    if (pan.cooked < 1) return null;
    resolve(world, pan, "burnt");
    return "burnt";
  }
  if (pan.phase === "entering" && pan.phaseTime >= ENTER_SECONDS) {
    enter(pan, "cooking");
    return "cracked";
  }
  if (pan.phase === "acting" && pan.phaseTime >= ACTION_SECONDS) {
    pan.stage = 1;
    pan.cooked = 0;
    enter(pan, "cooking");
  } else if (pan.phase === "leaving" && pan.phaseTime >= LEAVE_SECONDS) {
    if (decided(world)) {
      world.status = world.lives <= 0 ? "lost" : "won";
      return null;
    }
    pan.recipe = world.deal ? world.deal(index) : pick(world.config.recipes, random);
    pan.stage = 0;
    pan.cooked = 0;
    pan.verdict = null;
    enter(pan, "entering");
    // Una sartén más cambia la estufa entera: se empieza con huevos nuevos en todas.
    if (world.config.pans > world.pans.length) world.pans = createPans(world.config, random);
  }
  return null;
}

/** Avanza la partida `STEP` segundos y devuelve lo que pasó, para los sonidos. */
export function step(world: World, random: () => number = Math.random): StepEvent[] {
  const events: StepEvent[] = [];
  world.newsFor = Math.max(0, world.newsFor - STEP);
  if (world.clock !== null && world.status === "playing") {
    world.clock = Math.max(0, world.clock - STEP);
    if (world.clock === 0) world.status = "timeup";
  }
  const { pans } = world;
  for (const index of pans.keys()) {
    if (world.status !== "playing" || world.pans !== pans) break;
    const event = stepPan(world, index, random);
    if (event) events.push(event);
  }
  return events;
}
