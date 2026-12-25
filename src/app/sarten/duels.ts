import type { Duel, DuelRun, NewDuel } from "@/shared/games/duels";

/** Reto que se está jugando: uno nuevo, o uno recibido. */
export type ActiveDuel = { duel: null; id: string; seed: number; to: string | null } | { duel: Duel; id: string; seed: number; to: string };
export type Outcome = "won" | "lost" | "tied";

export const newChallenge = (to: string | null): ActiveDuel => ({
  duel: null,
  id: crypto.randomUUID(),
  seed: crypto.getRandomValues(new Uint32Array(1))[0],
  to,
});
export const answerTo = (duel: Duel): ActiveDuel => ({ duel, id: duel.id, seed: duel.seed, to: duel.from.name });

export const compare = (mine: number, theirs: number): Outcome => (mine === theirs ? "tied" : mine > theirs ? "won" : "lost");

/** Un reto visto desde `me`. */
export function sideOf(duel: Duel, me: string) {
  const mine = duel.from.name === me ? duel.from : duel.answer;
  const theirs = duel.from.name === me ? duel.answer : duel.from;
  return {
    rival: theirs?.name ?? duel.to,
    /** Me toca jugar a mí. */
    waiting: !duel.answer && duel.from.name !== me,
    result: mine && theirs ? { mine: mine.score, theirs: theirs.score, outcome: compare(mine.score, theirs.score) } : null,
  };
}

type Store = Pick<Storage, "getItem" | "setItem">;
const SEEN_KEY = "sarten:retos-vistos";
/** Retos por jugar y resultados que aún no se han mirado. */
export function countNews(store: Pick<Store, "getItem">, duels: readonly Duel[], me: string) {
  const seen = Number(store.getItem(SEEN_KEY)) || 0;
  return duels.filter((duel) => sideOf(duel, me).waiting || (duel.from.name === me && (duel.answeredAt ?? 0) > seen)).length;
}
export function markSeen(store: Store, duels: readonly Duel[]) {
  const latest = Math.max(Number(store.getItem(SEEN_KEY)) || 0, ...duels.map((duel) => duel.answeredAt ?? 0));
  store.setItem(SEEN_KEY, String(latest));
}

async function request(url: string, body?: unknown) {
  const res = await fetch(url, body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json();
}
export const fetchDuels = async (name: string): Promise<Duel[]> => (await request(`/api/duels?name=${encodeURIComponent(name)}`)).duels;
export const fetchDuel = async (id: string): Promise<Duel> => (await request(`/api/duels/${encodeURIComponent(id)}`)).duel;
export const fetchPlayers = async (): Promise<string[]> => (await request("/api/duels/players")).players;

type Pending = { url: string; body: NewDuel | DuelRun };
const PENDING_KEY = "sarten:retos-pendientes";

function readPending(store: Pick<Store, "getItem">): Pending[] {
  try {
    const saved = JSON.parse(store.getItem(PENDING_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
const savePending = (store: Store, pending: Pending[]) => store.setItem(PENDING_KEY, JSON.stringify(pending));

/** El servidor lo entendió y no lo quiere: reintentar no sirve. */
const rejected = (error: unknown) => error instanceof Error && "status" in error && [400, 404, 409].includes(error.status as number);

/** Envía las partidas de reto que falten. Las que fallen por conexión quedan para la próxima vez. */
export async function flushDuels(store: Store, send = request): Promise<"sent" | "unsent" | "rejected"> {
  let result: "sent" | "unsent" | "rejected" = "sent";
  for (const item of readPending(store)) {
    try {
      await send(item.url, item.body);
    } catch (error) {
      if (!rejected(error)) {
        result = "unsent";
        continue;
      }
      result = "rejected";
    }
    savePending(store, readPending(store).filter(({ url, body }) => url !== item.url || JSON.stringify(body) !== JSON.stringify(item.body)));
  }
  return result;
}

/** Guarda la partida antes de enviarla, para no perderla si se corta la conexión. */
export function queueRun(store: Store, { duel, id, seed, to }: ActiveDuel, run: DuelRun) {
  const item: Pending = duel ? { url: `/api/duels/${id}`, body: run } : { url: "/api/duels", body: { id, seed, to, run } };
  savePending(store, [...readPending(store), item]);
}
