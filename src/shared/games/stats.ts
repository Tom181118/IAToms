import { z } from "zod";

/** Una visita: la primera de este dispositivo en el día. No lleva nombre ni nada que identifique a la persona. */
export const visitInput = z.object({
  /** Es la primera vez que este dispositivo abre el juego. */
  first: z.boolean(),
  platform: z.enum(["ios", "android", "other"]),
});
export type Visit = z.infer<typeof visitInput>;

export type Stats = {
  /** Dispositivos distintos. */
  players: number;
  /** Por día (AAAA-MM-DD): cuántos jugaron y cuántos eran nuevos. */
  days: Record<string, { visits: number; news: number }>;
  /** Jugadores por país (código de dos letras) y por tipo de teléfono. */
  countries: Record<string, number>;
  platforms: Partial<Record<Visit["platform"], number>>;
};
export type StatsResponse = { stats: Stats; today: string; named: number };
