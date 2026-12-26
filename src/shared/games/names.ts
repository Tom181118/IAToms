import { z } from "zod";
import type { GameId } from "./config";

/** Rankings donde solo puede guardar quien registró el nombre. */
export const namedGames: readonly GameId[] = ["sarten", "sarten-infinito", "helicoptero", "helicoptero-selva"];

/** Secreto que cada dispositivo inventa y guarda: demuestra que el nombre es suyo. */
export const deviceToken = z.string().min(20).max(100);

export const nameInput = z.object({ name: z.string().trim().min(1).max(20), token: deviceToken });

/** `name`: cómo quedó registrado. */
export type NameResponse = { name: string } | { error: "taken" | "reserved" | "invalid" };
