import type { GameId } from "./config";
import type { NameResponse } from "./names";

/**
 * Nombre con el que se guardan los récords de este dispositivo, y lo que ya llegó al ranking.
 * Es el mismo en todos los juegos. Las claves empiezan por "sarten:" porque nació ahí: cambiarlas borraría los nombres ya puestos.
 */
export const NAME_LENGTH = 20;
/** Cambiar esta clave hace que el juego vuelva a pedir el nombre a todo el mundo. */
const NAME_KEY = "sarten:nombre-3";
const OLD_NAME_KEYS = ["sarten:nombre-2", "sarten:nombre"];
const TOKEN_KEY = "sarten:dispositivo";
const sentKey = (game: GameId) => `sarten:enviado:${game}`;
type Store = Pick<Storage, "getItem" | "setItem">;

const ADMIN_KEY = "sarten:clave-admin";
export const readKey = (store: Pick<Store, "getItem">) => store.getItem(ADMIN_KEY) ?? "";
export const saveKey = (store: Store, key: string) => store.setItem(ADMIN_KEY, key.trim());
/** Una cabecera no admite cualquier letra, y las claves solo tienen letras simples. */
export const isKeyLike = (key: string) => /^[\x21-\x7e]+$/.test(key);

const tidy = (name: string) => name.trim().replace(/\s+/g, " ").slice(0, NAME_LENGTH).trim();

export const readName = (store: Pick<Store, "getItem">) => tidy(store.getItem(NAME_KEY) ?? "");

/** Nombre para proponer al pedirlo: el actual, o el que se usaba antes del reinicio. */
export const suggestedName = (store: Pick<Store, "getItem">) => readName(store) || tidy(OLD_NAME_KEYS.map((key) => store.getItem(key)).find(Boolean) ?? "");

/** Secreto de este dispositivo: demuestra que el nombre es suyo. */
function readToken(store: Store) {
  const saved = store.getItem(TOKEN_KEY);
  if (saved) return saved;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  store.setItem(TOKEN_KEY, token);
  return token;
}

export type NameProblem = "taken" | "reserved" | "invalid" | "offline";

/** Registra el nombre y, solo si queda para este dispositivo, lo guarda. */
export async function registerName(store: Store, typed: string, send = postName): Promise<{ name: string } | { error: NameProblem }> {
  const name = tidy(typed);
  if (!name) return { error: "invalid" };
  try {
    const answer = await send({ name, token: readToken(store) }, readKey(store));
    if ("name" in answer) store.setItem(NAME_KEY, answer.name);
    return answer;
  } catch {
    return { error: "offline" };
  }
}

async function postName(body: { name: string; token: string }, key: string): Promise<NameResponse> {
  const headers = new Headers({ "Content-Type": "application/json" });
  // Solo hace falta para el nombre de quien administra.
  if (isKeyLike(key)) headers.set("Authorization", `Bearer ${key}`);
  const res = await fetch("/api/names", { method: "POST", headers, body: JSON.stringify(body) });
  if (!res.ok && ![400, 403, 409].includes(res.status)) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function post(game: GameId, entry: { name: string; score: number; token: string }) {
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
    await send(game, { ...entry, token: readToken(store) });
  } catch {
    return false;
  }
  store.setItem(sentKey(game), JSON.stringify(entry));
  return true;
}
