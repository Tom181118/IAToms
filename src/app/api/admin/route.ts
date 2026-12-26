import { isAdmin } from "@/server/admin";

/** Comprueba la clave de administración. */
export async function GET(request: Request) {
  return new Response(null, { status: isAdmin(request) ? 204 : 401, headers: { "Cache-Control": "private, no-store" } });
}
