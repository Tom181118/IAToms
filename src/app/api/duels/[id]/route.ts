import { duelStore } from "@/server/duels";
import { duelRun } from "@/shared/games/duels";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const duel = await duelStore.find((await params).id);
  return duel ? Response.json({ duel }) : Response.json({ error: "missing" }, { status: 404 });
}

/** Responde a un reto. */
export async function POST(request: Request, { params }: Context) {
  const input = duelRun.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Partida no válida" }, { status: 400 });
  const result = await duelStore.answer((await params).id, input.data);
  return Response.json(result, { status: "duel" in result ? 200 : result.error === "missing" ? 404 : 409 });
}
