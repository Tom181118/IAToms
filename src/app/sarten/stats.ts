import type { StatsResponse, Visit } from "@/shared/games/stats";

type Store = Pick<Storage, "getItem" | "setItem">;
const VISIT_KEY = "sarten:visita";
const KEY_KEY = "sarten:clave-admin";

/** Avisa de la visita una vez al día. Si no hay conexión, se intenta la próxima vez. */
export async function reportVisit(store: Store, platform: Visit["platform"], today = new Date().toDateString(), send = postVisit) {
  const last = store.getItem(VISIT_KEY);
  if (last === today) return;
  // Se anota antes de enviar, para no contar dos veces si la página se abre dos veces seguidas.
  store.setItem(VISIT_KEY, today);
  try {
    await send({ first: !last, platform });
  } catch {
    store.setItem(VISIT_KEY, last ?? "");
  }
}

async function postVisit(visit: Visit) {
  const res = await fetch("/api/stats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(visit), keepalive: true });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/** Con este nombre aparece el botón de estadísticas. No da permiso: para ver los datos hace falta la clave. */
export const isAdminName = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() === "tomas";

export const readKey = (store: Pick<Store, "getItem">) => store.getItem(KEY_KEY) ?? "";
export const saveKey = (store: Store, key: string) => store.setItem(KEY_KEY, key.trim());

/** `null`: la clave no vale. */
export async function fetchStats(key: string): Promise<StatsResponse | null> {
  // Una cabecera no admite cualquier letra, y la clave solo tiene letras simples.
  if (!/^[\x21-\x7e]+$/.test(key)) return null;
  const res = await fetch("/api/stats", { headers: { Authorization: `Bearer ${key}` } });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Los últimos `count` días hasta hoy, del más nuevo al más viejo. */
export function lastDays({ stats, today }: StatsResponse, count: number) {
  const start = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(start - i * 86_400_000).toISOString().slice(0, 10);
    return { day, ...(stats.days[day] ?? { visits: 0, news: 0 }) };
  });
}
