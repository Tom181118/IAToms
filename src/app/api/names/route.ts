import { isAdmin } from "@/server/admin";
import { isReserved, nameStore } from "@/server/names";
import { scoreStore } from "@/server/scores";
import { type NameResponse, nameInput, namedGames } from "@/shared/games/names";

const answer = (body: NameResponse, status = 200) => Response.json(body, { status });

/** Registra un nombre para el ranking. Cada nombre es de una sola persona, y cada dispositivo tiene uno. */
export async function POST(request: Request) {
  const input = nameInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return answer({ error: "invalid" }, 400);
  const reserved = isReserved(input.data.name);
  if (reserved && !isAdmin(request)) return answer({ error: "reserved" }, 403);
  const claimed = await nameStore.claim(input.data.name, input.data.token, reserved);
  if (!claimed) return answer({ error: "taken" }, 409);
  // Al cambiar de nombre, los récords no se quedan repetidos con el anterior.
  for (const old of claimed.released) await Promise.all(namedGames.map((game) => scoreStore.remove(game, old)));
  return answer({ name: claimed.name });
}
