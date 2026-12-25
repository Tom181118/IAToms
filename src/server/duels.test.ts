import { expect, test } from "vitest";
import { duelRun, type NewDuel } from "@/shared/games/duels";
import { createDuelStore } from "./duels";
import { createMemoryFile } from "./json-file";

const run = (name: string, score = 5) => ({ name, score, moves: score ? [[10, score] as [number, number]] : [] });
const duel = (id: string, from: string, to: string | null): NewDuel => ({ id, seed: 1, to, run: run(from) });
const store = () => createDuelStore(createMemoryFile(), () => 7);

test("el rival ve el reto, lo responde y los dos ven el resultado", async () => {
  const duels = store();
  await duels.create(duel("reto-0001", "Ana", "Leo"));
  expect(await duels.of("Leo")).toHaveLength(1);
  expect(await duels.of("Eva")).toEqual([]);
  expect(await duels.answer("reto-0001", run("Leo", 9))).toMatchObject({ duel: { answer: { score: 9 }, answeredAt: 7 } });
  expect((await duels.of("Ana"))[0].answer?.name).toBe("Leo");
});

test("un reenvío no crea dos retos ni cambia la respuesta", async () => {
  const duels = store();
  await duels.create(duel("reto-0001", "Ana", "Leo"));
  await duels.create(duel("reto-0001", "Ana", "Leo"));
  expect(await duels.of("Ana")).toHaveLength(1);
  await duels.answer("reto-0001", run("Leo", 3));
  expect(await duels.answer("reto-0001", run("Leo", 9))).toMatchObject({ duel: { answer: { score: 3 } } });
});

test("solo responde quien toca, y un enlace vale para el primero", async () => {
  const duels = store();
  await duels.create(duel("reto-0001", "Ana", "Leo"));
  await duels.create(duel("reto-0002", "Ana", null));
  expect(await duels.answer("nada-0000", run("Leo"))).toEqual({ error: "missing" });
  expect(await duels.answer("reto-0001", run("Eva"))).toEqual({ error: "other" });
  expect(await duels.answer("reto-0002", run("Ana"))).toEqual({ error: "own" });
  expect(await duels.answer("reto-0002", run("Eva"))).toHaveProperty("duel");
  expect(await duels.answer("reto-0002", run("Leo"))).toEqual({ error: "taken" });
});

test("no pierde retos creados a la vez y conserva los 300 últimos", async () => {
  const duels = store();
  await Promise.all([1, 2, 3, 4].map((n) => duels.create(duel(`junto-000${n}`, "Ana", null))));
  expect(await duels.of("Ana")).toHaveLength(4);
  for (let n = 0; n < 300; n++) await duels.create(duel(`nuevo-${1000 + n}`, "Leo", null));
  expect(await duels.of("Ana")).toEqual([]);
});

test("rechaza marcadores imposibles", () => {
  expect(duelRun.safeParse(run("Ana")).success).toBe(true);
  expect(duelRun.safeParse({ name: "Ana", score: 5, moves: [] }).success).toBe(false);
  expect(duelRun.safeParse({ name: "Ana", score: 2, moves: [[20, 1], [10, 2]] }).success).toBe(false);
  expect(duelRun.safeParse({ name: "Ana", score: 9999, moves: [[10, 9999]] }).success).toBe(false);
});
