import { Redis } from "@upstash/redis";
import type { GameId, ScoreEntry } from "@/shared/games/config";

const TOP = 10;
const KEEP = 100;

export interface ScoreStore {
  persistent: boolean;
  /** Guarda el puntaje solo si mejora el que ya tenía ese nombre. */
  save(game: GameId, entry: ScoreEntry): Promise<void>;
  top(game: GameId): Promise<ScoreEntry[]>;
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
  };
}

function createStore(): ScoreStore {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return createMemoryStore();
  // Sin deserializar: un nombre como "123" debe seguir siendo texto.
  return createRedisStore(new Redis({ url, token, automaticDeserialization: false }));
}

export const scoreStore = createStore();
