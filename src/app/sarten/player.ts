import type { GameId } from "@/shared/games/config";

/** Nombre con el que se guardan los récords de este dispositivo, y lo que ya llegó al ranking. */
export const NAME_LENGTH = 20;
const NAME_KEY = "sarten:nombre";
const ASKED_KEY = "sarten:nombre-pedido";
const sentKey = (game: GameId) => `sarten:enviado:${game}`;
type Store = Pick<Storage, "getItem" | "setItem">;

const tidy = (name: string) => name.trim().replace(/\s+/g, " ").slice(0, NAME_LENGTH).trim();

export const readName = (store: Pick<Store, "getItem">) => tidy(store.getItem(NAME_KEY) ?? "");

/** Devuelve el nombre guardado, o "" si no había nada que guardar. */
export function saveName(store: Store, typed: string) {
  const name = tidy(typed);
  if (name) store.setItem(NAME_KEY, name);
  return name;
}

/** El nombre se pide solo una vez, aunque se responda "Ahora no". */
export const shouldAskName = (store: Store) => !readName(store) && store.getItem(ASKED_KEY) !== "1";
export const nameAsked = (store: Store) => store.setItem(ASKED_KEY, "1");

async function post(game: GameId, entry: { name: string; score: number }) {
  const res = await fetch(`/api/games/${game}/scores`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/**
 * Sube el récord si aún no llegó con este nombre. Lo enviado se anota solo al confirmarse,
 * así que lo que falle por falta de conexión se reintenta la próxima vez. Devuelve si está en el ranking.
 */
export async function sendRecord(store: Store, game: GameId, score: number, send = post) {
  const name = readName(store);
  if (!name || score <= 0) return false;
  const entry = { name, score };
  if (store.getItem(sentKey(game)) === JSON.stringify(entry)) return true;
  try {
    await send(game, entry);
  } catch {
    return false;
  }
  store.setItem(sentKey(game), JSON.stringify(entry));
  return true;
}
