import { z } from "zod";

/** Retos 1 contra 1: los dos cocinan los mismos huevos, cada quien cuando pueda, y gana quien haga más puntos. */
export const DUEL_SECONDS = 60;
const MAX_SCORE = 600;

const name = z.string().trim().min(1).max(20);
/** Marcador a lo largo de la partida: décimas de segundo y puntos hasta ahí. */
const moves = z.array(z.tuple([z.number().int().min(0).max(DUEL_SECONDS * 10), z.number().int().min(1).max(MAX_SCORE)])).max(200);

export const duelRun = z
  .object({ name, score: z.number().int().min(0).max(MAX_SCORE), moves })
  .refine(({ score, moves }) => (moves.at(-1)?.[1] ?? 0) === score, "El marcador no cuadra")
  .refine(({ moves }) => moves.every(([at, points], i) => i === 0 || (at >= moves[i - 1][0] && points > moves[i - 1][1])), "El marcador retrocede");

export const newDuel = z.object({
  /** Lo elige quien reta, para que un reenvío no cree dos retos. */
  id: z.string().regex(/^[\w-]{8,40}$/),
  seed: z.number().int().min(0).max(0xffffffff),
  /** Nombre del rival, o `null` si vale para quien abra el enlace. */
  to: name.nullable(),
  run: duelRun,
});

export type DuelRun = z.infer<typeof duelRun>;
export type Moves = DuelRun["moves"];
export type NewDuel = z.infer<typeof newDuel>;
export type Duel = {
  id: string;
  seed: number;
  to: string | null;
  from: DuelRun;
  answer: DuelRun | null;
  at: number;
  answeredAt: number | null;
};
