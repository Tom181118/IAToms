import { scoreStore } from "@/server/scores";
import { type GameId, games, isGameId, type ScoresResponse, scoreInput } from "@/shared/games/config";

type Context = { params: Promise<{ game: string }> };

const notFound = () => Response.json({ error: "Juego desconocido" }, { status: 404 });

async function ranking(game: GameId) {
  const body: ScoresResponse = { scores: await scoreStore.top(game), persistent: scoreStore.persistent };
  return Response.json(body);
}

export async function GET(_request: Request, { params }: Context) {
  const { game } = await params;
  return isGameId(game) ? ranking(game) : notFound();
}

export async function POST(request: Request, { params }: Context) {
  const { game } = await params;
  if (!isGameId(game)) return notFound();

  const input = scoreInput.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.score > games[game].maxScore) {
    return Response.json({ error: "Puntaje no válido" }, { status: 400 });
  }
  await scoreStore.save(game, input.data);
  return ranking(game);
}
