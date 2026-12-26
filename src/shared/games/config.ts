import { z } from "zod";

/** Juegos con ranking. `maxScore` rechaza puntajes imposibles. */
export const games = {
  helicoptero: { maxScore: 2000 },
  "helicoptero-selva": { maxScore: 2000 },
  sarten: { maxScore: 5000 },
  "sarten-infinito": { maxScore: 100_000 },
  /** No es un juego: sirve para comprobar en producción que se guarda, sin tocar los rankings reales. */
  prueba: { maxScore: 100 },
} as const;

export type GameId = keyof typeof games;

export const isGameId = (id: string): id is GameId => Object.hasOwn(games, id);

export const scoreInput = z.object({
  name: z.string().trim().min(1).max(20),
  score: z.number().int().nonnegative(),
  /** Solo en los juegos con nombres registrados. */
  token: z.string().max(100).optional(),
});

export type ScoreEntry = { name: string; score: number };
export type ScoresResponse = { scores: ScoreEntry[]; persistent: boolean };
