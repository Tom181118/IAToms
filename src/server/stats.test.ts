import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { isAdmin, parseHashes } from "./admin";
import { createMemoryFile } from "./json-file";
import { createStatsStore, dayIn } from "./stats";

test("cuenta jugadores una vez y visitas cada día", async () => {
  const store = createStatsStore(createMemoryFile());
  await store.add({ first: true, platform: "ios" }, "CR", "2026-12-25");
  await store.add({ first: true, platform: "android" }, "CR", "2026-12-25");
  await store.add({ first: false, platform: "ios" }, "CR", "2026-12-26");
  expect(await store.read()).toEqual({
    players: 2,
    days: { "2026-12-25": { visits: 2, news: 2 }, "2026-12-26": { visits: 1, news: 0 } },
    countries: { CR: 2 },
    platforms: { ios: 1, android: 1 },
  });
});

test("no pierde visitas simultáneas y conserva 90 días", async () => {
  const store = createStatsStore(createMemoryFile());
  await Promise.all([1, 2, 3, 4].map(() => store.add({ first: true, platform: "other" }, "MX", "2026-01-01")));
  expect((await store.read()).players).toBe(4);
  for (let i = 0; i < 90; i++) await store.add({ first: false, platform: "other" }, "MX", new Date(Date.UTC(2026, 1, 1 + i)).toISOString().slice(0, 10));
  const { days, players } = await store.read();
  expect(Object.keys(days)).toHaveLength(90);
  expect(days["2026-01-01"]).toBeUndefined();
  expect(players).toBe(4);
});

test("el día es el de quien juega", () => {
  const now = new Date("2026-12-26T03:00:00Z");
  expect(dayIn("America/Costa_Rica", now)).toBe("2026-12-25");
  expect(dayIn("no/existe", now)).toBe("2026-12-26");
  expect(dayIn(null, now)).toBe("2026-12-26");
});

test("solo entra quien trae una de las claves", () => {
  const hash = createHash("sha256").update("secreta").digest("hex");
  const otherHash = createHash("sha256").update("segunda").digest("hex");
  const ask = (authorization?: string) => isAdmin(new Request("http://test", { headers: authorization ? { authorization } : {} }), [hash, otherHash]);
  expect(ask("Bearer secreta")).toBe(true);
  expect(ask("Bearer segunda")).toBe(true);
  expect(ask("Bearer otra")).toBe(false);
  expect(ask("secreta")).toBe(false);
  expect(ask()).toBe(false);
});

test("sin claves configuradas, o mal escritas, no entra nadie", () => {
  const hash = createHash("sha256").update("secreta").digest("hex");
  const request = new Request("http://test", { headers: { authorization: "Bearer secreta" } });
  expect(isAdmin(request, parseHashes(undefined))).toBe(false);
  expect(isAdmin(request, parseHashes("mal,,"))).toBe(false);
  expect(isAdmin(request, parseHashes(`mal, ${hash}`))).toBe(true);
});
