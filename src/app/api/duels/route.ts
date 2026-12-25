import { duelStore } from "@/server/duels";
import { newDuel } from "@/shared/games/duels";

/** Retos enviados y recibidos por un nombre. */
export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name")?.trim();
  if (!name) return Response.json({ error: "Falta el nombre" }, { status: 400 });
  return Response.json({ duels: await duelStore.of(name) });
}

export async function POST(request: Request) {
  const input = newDuel.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.to === input.data.run.name) return Response.json({ error: "Reto no válido" }, { status: 400 });
  return Response.json({ duel: await duelStore.create(input.data) });
}
