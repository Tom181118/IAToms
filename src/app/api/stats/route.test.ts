import { expect, test } from "vitest";
import { GET, POST } from "./route";

const post = (body: unknown) => POST(new Request("http://test", { method: "POST", body: JSON.stringify(body) }));

test("cualquiera suma una visita, pero nadie lee sin la clave", async () => {
  expect((await post({ first: true, platform: "ios" })).status).toBe(204);
  expect((await post({ first: "sí" })).status).toBe(400);
  const res = await GET(new Request("http://test", { headers: { authorization: "Bearer Tomás".normalize("NFD").replace(/[\u0300-\u036f]/g, "") } }));
  expect(res.status).toBe(401);
  expect(await res.json()).not.toHaveProperty("stats");
});
