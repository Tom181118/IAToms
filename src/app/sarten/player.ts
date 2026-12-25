import type { GameId } from "@/shared/games/config";

/** Nombre con el que se guardan los récords de este dispositivo, y lo que ya llegó al ranking. */
export const NAME_LENGTH = 20;
/** Cambiar esta clave hace que el juego vuelva a pedir el nombre a todo el mundo. */
const NAME_KEY = "sarten:nombre-2";
const OLD_NAME_KEY = "sarten:nombre";
const sentKey = (game: GameId) => `sarten:enviado:${game}`;
type Store = Pick<Storage, "getItem" | "setItem">;

const tidy = (name: string) => name.trim().replace(/\s+/g, " ").slice(0, NAME_LENGTH).trim();

export const readName = (store: Pick<Store, "getItem">) => tidy(store.getItem(NAME_KEY) ?? "");

/** Nombre para proponer al pedirlo: el actual, o el que se usaba antes del reinicio. */
export const suggestedName = (store: Pick<Store, "getItem">) => readName(store) || tidy(store.getItem(OLD_NAME_KEY) ?? "");

/** Devuelve el nombre guardado, o "" si no había nada que guardar. */
export function saveName(store: Store, typed: string) {
  const name = tidy(typed);
  if (name) store.setItem(NAME_KEY, name);
  return name;
}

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
