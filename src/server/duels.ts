import type { Duel, DuelRun, NewDuel } from "@/shared/games/duels";
import { createBlobFile, createMemoryFile, hasBlob, type JsonFile, updateFile } from "./json-file";

const KEEP = 300;
const LISTED = 30;

export type AnswerResult = { duel: Duel } | { error: "missing" | "own" | "other" | "taken" };

/** Todos los retos en un archivo, del más nuevo al más viejo: abrir el juego cuesta una sola lectura. */
export function createDuelStore(file: JsonFile<Duel[]>, now = Date.now) {
  const all = async () => (await file.read())?.data ?? [];
  return {
    async find(id: string) {
      return (await all()).find((duel) => duel.id === id) ?? null;
    },
    async of(name: string) {
      return (await all()).filter((duel) => [duel.from.name, duel.to, duel.answer?.name].includes(name)).slice(0, LISTED);
    },
    /** Crea un reto. Si ya existía es un reenvío, y se deja como estaba. */
    async create({ id, seed, to, run }: NewDuel) {
      let duel: Duel = { id, seed, to, from: run, answer: null, at: now(), answeredAt: null };
      await updateFile(file, (duels) => {
        const existing = duels?.find((other) => other.id === id);
        if (existing) duel = existing;
        return existing ? null : [duel, ...(duels ?? [])].slice(0, KEEP);
      });
      return duel;
    },
    /** Solo cuenta la primera respuesta. */
    async answer(id: string, run: DuelRun): Promise<AnswerResult> {
      let result: AnswerResult = { error: "missing" };
      await updateFile(file, (duels) => {
        const duel = duels?.find((other) => other.id === id);
        if (!duels || !duel) {
          result = { error: "missing" };
        } else if (duel.answer) {
          result = duel.answer.name === run.name ? { duel } : { error: "taken" };
        } else if (duel.from.name === run.name) {
          result = { error: "own" };
        } else if (duel.to !== null && duel.to !== run.name) {
          result = { error: "other" };
        } else {
          const answered = { ...duel, answer: run, answeredAt: now() };
          result = { duel: answered };
          return duels.map((other) => (other === duel ? answered : other));
        }
        return null;
      });
      return result;
    },
  };
}

export const duelStore = createDuelStore(hasBlob() ? createBlobFile("duels/sarten.json") : createMemoryFile());
