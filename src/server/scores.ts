import { Redis } from "@upstash/redis";
import type { GameId, ScoreEntry } from "@/shared/games/config";
import { createBlobFile, hasBlob, type JsonFile, updateFile } from "./json-file";

const TOP = 10;
const KEEP = 100;

export interface ScoreStore {
  persistent: boolean;
  /** Guarda el puntaje solo si mejora el que ya tenía ese nombre. */
  save(game: GameId, entry: ScoreEntry): Promise<void>;
  top(game: GameId): Promise<ScoreEntry[]>;
  /** Quita el récord de un nombre. */
  remove(game: GameId, name: string): Promise<void>;
  /** Todos los nombres guardados, del mejor al peor. */
  names(game: GameId): Promise<string[]>;
}

export function createMemoryStore(): ScoreStore {
  const data = new Map<GameId, Map<string, number>>();
  const sorted = (game: GameId) =>
    [...(data.get(game) ?? [])].map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score);
  return {
    persistent: false,
    async save(game, { name, score }) {
      const scores = data.get(game) ?? new Map<string, number>();
      scores.set(name, Math.max(score, scores.get(name) ?? 0));
      data.set(game, scores);
      for (const extra of sorted(game).slice(KEEP)) scores.delete(extra.name);
    },
    async top(game) {
      return sorted(game).slice(0, TOP);
    },
    async remove(game, name) {
      data.get(game)?.delete(name);
    },
    async names(game) {
      return sorted(game).map(({ name }) => name);
    },
  };
}

export function createRedisStore(redis: Redis): ScoreStore {
  const key = (game: GameId) => `scores:${game}`;
  return {
    persistent: true,
    async save(game, { name, score }) {
      await redis
        .multi()
        .zadd(key(game), { gt: true }, { score, member: name })
        .zremrangebyrank(key(game), 0, -KEEP - 1)
        .exec();
    },
    async top(game) {
      const flat = await redis.zrange<string[]>(key(game), 0, TOP - 1, { rev: true, withScores: true });
      const entries: ScoreEntry[] = [];
      for (let i = 0; i < flat.length; i += 2) entries.push({ name: flat[i], score: Number(flat[i + 1]) });
      return entries;
    },
    async remove(game, name) {
      await redis.zrem(key(game), name);
    },
    async names(game) {
      return redis.zrange<string[]>(key(game), 0, -1, { rev: true });
    },
  };
}

/** Un archivo por juego. */
export function createFileStore(files: (game: GameId) => JsonFile<ScoreEntry[]>): ScoreStore {
  const all = async (game: GameId) => (await files(game).read())?.data ?? [];
  return {
    persistent: true,
    async save(game, entry) {
      await updateFile(files(game), (saved) => {
        const entries = saved ?? [];
        const previous = entries.find(({ name }) => name === entry.name);
        if (previous && previous.score >= entry.score) return null;
        const next = [...entries.filter((other) => other !== previous), entry]
          .sort((a, b) => b.score - a.score)
          .slice(0, KEEP);
        // No entra entre los guardados: no hay nada que escribir.
        return next.includes(entry) ? next : null;
      });
    },
    async top(game) {
      return (await all(game)).slice(0, TOP);
    },
    async remove(game, name) {
      await updateFile(files(game), (saved) => (saved?.some((entry) => entry.name === name) ? saved.filter((entry) => entry.name !== name) : null));
    },
    async names(game) {
      return (await all(game)).map(({ name }) => name);
    },
  };
}

function createStore(): ScoreStore {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    return hasBlob() ? createFileStore((game) => createBlobFile(`scores/${game}.json`)) : createMemoryStore();
  }
  // Sin deserializar: un nombre como "123" debe seguir siendo texto.
  return createRedisStore(new Redis({ url, token, automaticDeserialization: false }));
}

export const scoreStore = createStore();
