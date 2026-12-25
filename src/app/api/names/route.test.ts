import { expect, test } from "vitest";
import { GET, POST as postScore } from "../games/[game]/scores/route";
import { POST } from "./route";

const [ana, leo] = ["a".repeat(36), "b".repeat(36)];
const ctx = { params: Promise.resolve({ game: "sarten" }) };
const send = (body: unknown) => new Request("http://test", { method: "POST", body: JSON.stringify(body) });
const claim = async (name: string, token: string) => (await POST(send({ name, token }))).status;
const score = async (name: string, token?: string) => (await postScore(send({ name, score: 9, token }), ctx)).status;
const names = async () => (await (await GET(new Request("http://test"), ctx)).json()).scores.map((entry: { name: string }) => entry.name);

test("solo quien registró el nombre guarda récords con él", async () => {
  expect(await claim("Ana", ana)).toBe(200);
  expect(await claim("ana", leo)).toBe(409);
  expect(await score("Ana", ana)).toBe(200);
  expect(await score("Ana", leo)).toBe(403);
  expect(await score("Ana")).toBe(403);
  expect(await names()).toEqual(["Ana"]);
  expect(await claim("Anita", ana)).toBe(200);
  expect(await names()).toEqual([]);
  expect(await score("Anita", ana)).toBe(200);
  expect(await names()).toEqual(["Anita"]);
});

test("el nombre de quien administra pide la clave", async () => {
  expect(await claim("Tomás", leo)).toBe(403);
  expect(await claim("", leo)).toBe(400);
  expect(await claim("Leo", "corto")).toBe(400);
});
