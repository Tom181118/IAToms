import { scoreStore } from "@/server/scores";

// Depende de lo que se vaya guardando: no se puede fijar al compilar.
export const dynamic = "force-dynamic";

/** Nombres registrados en los rankings del juego, para elegir rival. */
export async function GET() {
  const names = await Promise.all([scoreStore.names("sarten-infinito"), scoreStore.names("sarten")]);
  return Response.json({ players: [...new Set(names.flat())] });
}
