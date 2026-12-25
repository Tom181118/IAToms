import { setTimeout as wait } from "node:timers/promises";
import { BlobError, get, put } from "@vercel/blob";

/** Archivo JSON que varias personas pueden cambiar a la vez sin pisarse. */
export interface JsonFile<T> {
  /** Última versión guardada, o `null` si aún no existe. */
  read(): Promise<{ data: T; etag: string } | null>;
  /** Escribe solo si nadie lo cambió desde `etag` (`null`: aún no existía). Devuelve si lo logró. */
  write(data: T, etag: string | null): Promise<boolean>;
}

const ATTEMPTS = 8;

/** Aplica un cambio. Si otra persona guardó a la vez, relee y lo intenta de nuevo. `change` devuelve `null` si no hay nada que escribir. */
export async function updateFile<T>(file: JsonFile<T>, change: (data: T | null) => T | null) {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await wait(Math.random() * 50 * 2 ** attempt);
    const current = await file.read();
    const next = change(current?.data ?? null);
    if (next === null || (await file.write(next, current?.etag ?? null))) return;
  }
  throw new Error("No se pudo guardar el archivo");
}

export const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export function createBlobFile<T>(path: string): JsonFile<T> {
  const read: JsonFile<T>["read"] = async () => {
    // Sin caché: hay que ver lo que se acaba de guardar.
    const file = await get(path, { access: "private", useCache: false });
    if (file?.statusCode !== 200) return null;
    return { data: await new Response(file.stream).json(), etag: file.blob.etag };
  };
  return {
    read,
    async write(data, etag) {
      try {
        await put(path, JSON.stringify(data), {
          access: "private",
          contentType: "application/json",
          ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
        });
        return true;
      } catch (error) {
        // Si el archivo cambió fue un choque con otra persona; si no, es un fallo de verdad.
        if (error instanceof BlobError && ((await read())?.etag ?? null) !== etag) return false;
        throw error;
      }
    },
  };
}

/** Para desarrollo y pruebas: se pierde al reiniciar. */
export function createMemoryFile<T>(): JsonFile<T> {
  let saved: { data: T; etag: string } | null = null;
  let version = 0;
  return {
    async read() {
      return structuredClone(saved);
    },
    async write(data, etag) {
      if ((saved?.etag ?? null) !== etag) return false;
      saved = { data: structuredClone(data), etag: String(++version) };
      return true;
    },
  };
}
