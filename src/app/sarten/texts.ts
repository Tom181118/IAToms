import type { Recipe } from "./eggs";
import type { Verdict } from "./engine";
import type { News } from "./levels";

export type Lang = "es" | "en";
type RecipeTexts = Record<Recipe["id"], { name: string; action: string }>;

const es = {
  canvas: "Doña Clueca, una gallina con pañuelo, vigila una estufa con huevos cocinándose en sartenes",
  menuLabel: "Menú del juego",
  best: (score: number) => `Récord: ${score}`,
  start: "A cocinar",
  resume: (level: number) => `Seguir en el nivel ${level}`,
  levels: "Niveles",
  guide: "Guía de color",
  help: "Cómo jugar",
  back: "Volver",
  menu: "Menú",
  pickEgg: "Elige un huevo",
  level: (level: number) => `Nivel ${level}`,
  locked: (level: number) => `Nivel ${level}, bloqueado`,
  morePans: "Una sartén más en cada fila",
  fromLevel: (level: number) => `desde el nivel ${level}`,
  guideTip: "Si el huevo brilla, está en su punto",
  helpLines: [
    "Doña Clueca es muy exigente con sus huevos.",
    "Toca la sartén cuando el huevo tenga el color del marco amarillo de su guía.",
    "Primero volteas, revuelves o doblas. Luego sirves.",
    "Si brilla, está en su punto: varios seguidos dan más puntos.",
    "Cada huevo servido te da 1 moneda. Crudo o quemado, pierdes una de tus 3 plumas.",
    "Cada 5 niveles hay una sartén más, y todo va más rápido.",
    "Con teclado: espacio, o 1 a 4 para elegir sartén.",
  ],
  feathers: (count: number) => `${count} ${count === 1 ? "pluma" : "plumas"}`,
  eggs: "huevos",
  pans: (count: number) => (count === 1 ? "1 sartén" : `${count} sartenes`),
  waitColor: ["Espera el color", "marcado y toca"],
  streak: (count: number) => `${count} seguidos`,
  order: (level: number) => `Comanda ${level}`,
  introTip: "Toca cuando el huevo tenga el color marcado",
  cook: "Cocinar",
  won: "¡Pedido listo!",
  wonLevel: (level: number) => `Nivel ${level} superado`,
  points: (score: number) => `${score} ${score === 1 ? "punto" : "puntos"}`,
  coins: (count: number) => `${count} ${count === 1 ? "moneda" : "monedas"}`,
  next: "Siguiente comanda",
  finished: "¡Cocina maestra!",
  finishedDetail: "Doña Clueca está orgullosa de ti",
  over: "¡Sin plumas!",
  overDetail: "Doña Clueca te echó de su cocina",
  retry: "Reintentar",
  mute: "Silenciar",
  unmute: "Activar sonido",
  raw: "Crudo",
  almost: "Casi",
  serve: "Servir",
  burnt: "Quemado",
  colorsOf: (recipe: string) => `Colores: ${recipe}`,
  verdicts: { raw: "¡Está crudo!", good: "¡Rico!", perfect: "¡En su punto!", burnt: "¡Al carbón!" } as Record<Verdict, string>,
  recipes: {
    frito: { name: "Huevo frito", action: "Voltear" },
    revuelto: { name: "Huevo revuelto", action: "Revolver" },
    tortilla: { name: "Tortilla", action: "Doblar" },
  } as RecipeTexts,
  newRecipe: (recipe: string) => `Nuevo: ${recipe.toLowerCase()}`,
  newPans: (count: number) => `¡Ahora con ${count} sartenes!`,
  flames: "Ojo: el fuego sube y baja",
};

export type Texts = typeof es;

const en: Texts = {
  canvas: "Mrs. Cluck, a hen in a headscarf, watches over a stove with eggs cooking in pans",
  menuLabel: "Game menu",
  best: (score) => `Best: ${score}`,
  start: "Start cooking",
  resume: (level) => `Continue level ${level}`,
  levels: "Levels",
  guide: "Color guide",
  help: "How to play",
  back: "Back",
  menu: "Menu",
  pickEgg: "Pick an egg",
  level: (level) => `Level ${level}`,
  locked: (level) => `Level ${level}, locked`,
  morePans: "One more pan in each row",
  fromLevel: (level) => `from level ${level}`,
  guideTip: "If the egg sparkles, it's just right",
  helpLines: [
    "Mrs. Cluck is very picky about her eggs.",
    "Tap the pan when the egg matches the color in the yellow frame of its guide.",
    "First you flip, stir or fold. Then you serve.",
    "If it sparkles, it's just right: several in a row score more points.",
    "Each egg served earns 1 coin. Raw or burnt, you lose one of your 3 feathers.",
    "Every 5 levels you get one more pan, and everything speeds up.",
    "On a keyboard: space, or 1 to 4 to pick a pan.",
  ],
  feathers: (count) => `${count} ${count === 1 ? "feather" : "feathers"}`,
  eggs: "eggs",
  pans: (count) => (count === 1 ? "1 pan" : `${count} pans`),
  waitColor: ["Wait for the marked", "color, then tap"],
  streak: (count) => `${count} in a row`,
  order: (level) => `Order ${level}`,
  introTip: "Tap when the egg turns the marked color",
  cook: "Cook",
  won: "Order up!",
  wonLevel: (level) => `Level ${level} complete`,
  points: (score) => `${score} ${score === 1 ? "point" : "points"}`,
  coins: (count) => `${count} ${count === 1 ? "coin" : "coins"}`,
  next: "Next order",
  finished: "Master chef!",
  finishedDetail: "Mrs. Cluck is proud of you",
  over: "Out of feathers!",
  overDetail: "Mrs. Cluck kicked you out of her kitchen",
  retry: "Try again",
  mute: "Mute",
  unmute: "Turn sound on",
  raw: "Raw",
  almost: "Almost",
  serve: "Serve",
  burnt: "Burnt",
  colorsOf: (recipe) => `Colors: ${recipe}`,
  verdicts: { raw: "It's raw!", good: "Yummy!", perfect: "Just right!", burnt: "Burnt to a crisp!" },
  recipes: {
    frito: { name: "Fried egg", action: "Flip" },
    revuelto: { name: "Scrambled egg", action: "Stir" },
    tortilla: { name: "Omelette", action: "Fold" },
  },
  newRecipe: (recipe) => `New: ${recipe.toLowerCase()}`,
  newPans: (count) => `Now with ${count} pans!`,
  flames: "Careful: the heat goes up and down",
};

export const texts: Record<Lang, Texts> = { es, en };

export function newsText(t: Texts, news: News) {
  if (news.kind === "recipe") return t.newRecipe(t.recipes[news.recipe.id].name);
  return news.kind === "pans" ? t.newPans(news.pans) : t.flames;
}

const LANG_KEY = "sarten:idioma";

export const readLang = (store: Pick<Storage, "getItem">): Lang => (store.getItem(LANG_KEY) === "en" ? "en" : "es");
export const saveLang = (store: Pick<Storage, "setItem">, lang: Lang) => store.setItem(LANG_KEY, lang);
