import { expect, test, vi } from "vitest";
import { isAdminName, lastDays, reportVisit } from "./stats";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

test("cuenta una visita al día, la primera como jugador nuevo", async () => {
  const store = fakeStore();
  const send = vi.fn(async () => {});
  send.mockRejectedValueOnce(new Error("sin conexión"));
  for (const day of ["lunes", "lunes", "lunes", "martes"]) await reportVisit(store, "ios", day, send);
  expect(send.mock.calls).toEqual([[{ first: true, platform: "ios" }], [{ first: true, platform: "ios" }], [{ first: false, platform: "ios" }]]);
});

test("el botón sale con el nombre de Tomás, con o sin tilde", () => {
  expect(["Tomás", "tomas", "TOMÁS"].every(isAdminName)).toBe(true);
  expect(isAdminName("Tomasa")).toBe(false);
});

test("los días sin visitas salen en cero", () => {
  const stats = { players: 1, days: { "2026-12-31": { visits: 3, news: 1 } }, countries: {}, platforms: {} };
  expect(lastDays({ stats, today: "2027-01-01", named: 0 }, 3).map(({ day, visits }) => [day, visits])).toEqual([["2027-01-01", 0], ["2026-12-31", 3], ["2026-12-30", 0]]);
});
