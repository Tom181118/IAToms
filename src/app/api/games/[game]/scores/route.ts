import { nameStore } from "@/server/names";
import { scoreStore } from "@/server/scores";
import { type GameId, games, isGameId, type ScoresResponse, scoreInput } from "@/shared/games/config";
import { namedGames } from "@/shared/games/names";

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
  const { name, score, token } = input.data;
  if (namedGames.includes(game) && !(token && (await nameStore.owns(name, token)))) {
    return Response.json({ error: "Ese nombre no está registrado en este dispositivo" }, { status: 403 });
  }
  await scoreStore.save(game, { name, score });
  return ranking(game);
}
