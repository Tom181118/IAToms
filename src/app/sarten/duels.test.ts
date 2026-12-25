import { expect, test, vi } from "vitest";
import type { Duel } from "@/shared/games/duels";
import { answerTo, countNews, flushDuels, markSeen, queueRun, sideOf } from "./duels";
import { act, createDuelWorld, scoreAt, STEP, step } from "./engine";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}
const run = (name: string, score: number) => ({ name, score, moves: [[10, score] as [number, number]] });
const duel = (extra: Partial<Duel> = {}): Duel => ({ id: "reto-0001", seed: 1, to: "Leo", from: run("Ana", 5), answer: null, at: 1, answeredAt: null, ...extra });

/** Juega un reto sirviendo cuando la cocción llega a `when`, y apunta qué huevos salieron en cada sartén. */
function play(seed: number, when: number) {
  const world = createDuelWorld(seed);
  const eggs = world.pans.map((pan) => [pan.recipe.id]);
  let steps = 0;
  while (world.status === "playing") {
    world.pans.forEach((pan, i) => pan.cooked >= when && act(world, i));
    const before = world.pans.map((pan) => pan.phase);
    step(world);
    world.pans.forEach((pan, i) => before[i] === "leaving" && pan.phase === "entering" && eggs[i].push(pan.recipe.id));
    steps++;
  }
  return { world, eggs, seconds: steps * STEP };
}

test("los dos rivales reciben los mismos huevos aunque jueguen a distinto ritmo", () => {
  const [fast, slow] = [play(42, 0.62), play(42, 0.76)];
  fast.eggs.forEach((eggs, i) => {
    const shared = Math.min(eggs.length, slow.eggs[i].length);
    expect(shared).toBeGreaterThan(5);
    expect(eggs.slice(0, shared)).toEqual(slow.eggs[i].slice(0, shared));
  });
  expect(play(43, 0.62).eggs).not.toEqual(fast.eggs);
});

test("un reto dura un minuto justo, no se acaba por fallar y apunta el marcador", () => {
  const bad = play(1, 0.1);
  expect(bad.seconds).toBeCloseTo(60, 1);
  expect(bad.world.score).toBe(0);
  const { world } = play(1, 0.68);
  expect(world.status).toBe("timeup");
  expect(world.score).toBeGreaterThan(20);
  expect(world.score).toBeLessThan(600);
  expect(world.moves.at(-1)?.[1]).toBe(world.score);
  expect(scoreAt(world.moves, 60)).toBe(world.score);
  expect(scoreAt(world.moves, 0)).toBe(0);
});

test("cada quien ve el reto desde su lado", () => {
  expect(sideOf(duel(), "Leo")).toEqual({ rival: "Ana", waiting: true, result: null });
  expect(sideOf(duel(), "Ana")).toEqual({ rival: "Leo", waiting: false, result: null });
  const done = duel({ answer: run("Leo", 9), answeredAt: 8 });
  expect(sideOf(done, "Leo").result).toEqual({ mine: 9, theirs: 5, outcome: "won" });
  expect(sideOf(done, "Ana").result?.outcome).toBe("lost");
});

test("avisa de retos por jugar y de resultados nuevos una sola vez", () => {
  const store = fakeStore();
  const done = duel({ id: "reto-0002", answer: run("Leo", 9), answeredAt: 8 });
  expect(countNews(store, [duel()], "Leo")).toBe(1);
  expect(countNews(store, [duel(), done], "Ana")).toBe(1);
  markSeen(store, [done]);
  expect(countNews(store, [duel(), done], "Ana")).toBe(0);
});

test("una partida sin conexión se reintenta, y una rechazada no", async () => {
  const store = fakeStore();
  queueRun(store, answerTo(duel()), run("Leo", 9));
  const send = vi.fn(async (_url: string, _body?: unknown): Promise<unknown> => ({}));
  send.mockRejectedValueOnce(new Error("sin conexión"));
  expect(await flushDuels(store, send)).toBe("unsent");
  expect(await flushDuels(store, send)).toBe("sent");
  expect(send).toHaveBeenLastCalledWith("/api/duels/reto-0001", run("Leo", 9));
  queueRun(store, { duel: null, id: "reto-0003", seed: 1, to: null }, run("Leo", 9));
  send.mockRejectedValueOnce(Object.assign(new Error("HTTP 409"), { status: 409 }));
  expect(await flushDuels(store, send)).toBe("rejected");
  await flushDuels(store, send);
  expect(send).toHaveBeenCalledTimes(3);
});
