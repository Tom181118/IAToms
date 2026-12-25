import { isAdmin } from "@/server/admin";
import { scoreStore } from "@/server/scores";
import { dayIn, statsStore } from "@/server/stats";
import { type StatsResponse, visitInput } from "@/shared/games/stats";

/** Estadísticas del juego, solo para quien administra. */
export async function GET(request: Request) {
  if (!isAdmin(request)) return Response.json({ error: "Sin permiso" }, { status: 401 });
  const [stats, ...names] = await Promise.all([statsStore.read(), scoreStore.names("sarten"), scoreStore.names("sarten-infinito")]);
  const body: StatsResponse = { stats, today: dayIn(request.headers.get("x-vercel-ip-timezone")), named: new Set(names.flat()).size };
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}

/** Suma una visita. El país lo pone Vercel; la dirección de internet no se guarda. */
export async function POST(request: Request) {
  const input = visitInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Visita no válida" }, { status: 400 });
  const country = request.headers.get("x-vercel-ip-country") ?? "";
  await statsStore.add(input.data, /^[A-Z]{2}$/.test(country) ? country : "??", dayIn(request.headers.get("x-vercel-ip-timezone")));
  return new Response(null, { status: 204 });
}
