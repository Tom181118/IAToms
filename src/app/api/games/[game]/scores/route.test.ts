import { expect, test } from "vitest";
import { GET, POST } from "./route";

const ctx = (game: string) => ({ params: Promise.resolve({ game }) });
const post = (body: string, game = "helicoptero") =>
  POST(new Request("http://test", { method: "POST", body }), ctx(game));

test("ordena el ranking y conserva el mejor puntaje de cada nombre", async () => {
  await post(JSON.stringify({ name: "Ana", score: 10 }), "prueba");
  await post(JSON.stringify({ name: "Leo", score: 20 }), "prueba");
  await post(JSON.stringify({ name: " Ana ", score: 5 }), "prueba");
  const res = await GET(new Request("http://test"), ctx("prueba"));
  expect((await res.json()).scores).toEqual([
    { name: "Leo", score: 20 },
    { name: "Ana", score: 10 },
  ]);
});

test.each(["helicoptero", "helicoptero-selva", "sarten"])("en %s no se guarda con un nombre sin registrar", async (game) => {
  expect((await post(JSON.stringify({ name: "Ana", score: 10 }), game)).status).toBe(403);
  const res = await GET(new Request("http://test"), ctx(game));
  expect((await res.json()).scores).toEqual([]);
});

test.each(["no es json", "{}", '{"name":"","score":1}', '{"name":"X","score":-1}', '{"name":"X","score":9999}'])(
  "rechaza %s",
  async (body) => {
    expect((await post(body)).status).toBe(400);
  },
);

test("rechaza juegos desconocidos", async () => {
  expect((await post('{"name":"X","score":1}', "toString")).status).toBe(404);
});
