import { setTimeout as wait } from "node:timers/promises";
import { Redis } from "@upstash/redis";
import { BlobError, get, put } from "@vercel/blob";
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

type Version = { entries: ScoreEntry[]; etag: string };

export interface ScoreFiles {
  /** Última versión guardada, o `null` si el juego aún no tiene archivo. */
  read(game: GameId): Promise<Version | null>;
  /** Escribe solo si nadie cambió el archivo desde `etag` (`null`: aún no existía). Devuelve si lo logró. */
  write(game: GameId, entries: ScoreEntry[], etag: string | null): Promise<boolean>;
}

const ATTEMPTS = 8;

/** Un archivo por juego. Si dos personas guardan a la vez, la segunda relee y lo intenta de nuevo. */
export function createFileStore(files: ScoreFiles): ScoreStore {
  return {
    persistent: true,
    async save(game, entry) {
      for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        if (attempt > 0) await wait(Math.random() * 50 * 2 ** attempt);
        const current = await files.read(game);
        const entries = current?.entries ?? [];
        const previous = entries.find(({ name }) => name === entry.name);
        if (previous && previous.score >= entry.score) return;
        const next = [...entries.filter((other) => other !== previous), entry]
          .sort((a, b) => b.score - a.score)
          .slice(0, KEEP);
        // No entra entre los guardados: no hay nada que escribir.
        if (!next.includes(entry)) return;
        if (await files.write(game, next, current?.etag ?? null)) return;
      }
      throw new Error(`No se pudo guardar el puntaje de ${game}`);
    },
    async top(game) {
      return ((await files.read(game))?.entries ?? []).slice(0, TOP);
    },
  };
}

function createBlobFiles(): ScoreFiles {
  const path = (game: GameId) => `scores/${game}.json`;
  const read: ScoreFiles["read"] = async (game) => {
    // Sin caché: hay que ver lo que se acaba de guardar.
    const file = await get(path(game), { access: "private", useCache: false });
    if (file?.statusCode !== 200) return null;
    return { entries: await new Response(file.stream).json(), etag: file.blob.etag };
  };
  return {
    read,
    async write(game, entries, etag) {
      try {
        await put(path(game), JSON.stringify(entries), {
          access: "private",
          contentType: "application/json",
          ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
        });
        return true;
      } catch (error) {
        // Si el archivo cambió fue un choque con otra persona; si no, es un fallo de verdad.
        if (error instanceof BlobError && ((await read(game))?.etag ?? null) !== etag) return false;
        throw error;
      }
    },
  };
}

function createStore(): ScoreStore {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    const hasBlob = process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID;
    return hasBlob ? createFileStore(createBlobFiles()) : createMemoryStore();
  }
  // Sin deserializar: un nombre como "123" debe seguir siendo texto.
  return createRedisStore(new Redis({ url, token, automaticDeserialization: false }));
}

export const scoreStore = createStore();
