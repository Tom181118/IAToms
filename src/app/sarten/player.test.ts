import { expect, test, vi } from "vitest";
import { nameAsked, readName, saveName, sendRecord, shouldAskName } from "./player";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

test("el nombre se recuerda limpio y no se vuelve a pedir", () => {
  const store = fakeStore();
  expect(shouldAskName(store)).toBe(true);
  expect(saveName(store, "   ")).toBe("");
  expect(shouldAskName(store)).toBe(true);
  expect(saveName(store, "  Ana   María  ")).toBe("Ana María");
  expect(readName(store)).toBe("Ana María");
  expect(shouldAskName(store)).toBe(false);
  expect(saveName(store, "x".repeat(50))).toHaveLength(20);
});

test("si se responde «Ahora no», tampoco se vuelve a pedir", () => {
  const store = fakeStore();
  nameAsked(store);
  expect(shouldAskName(store)).toBe(false);
});

test("sin nombre o sin puntos no se manda nada", async () => {
  const store = fakeStore();
  const send = vi.fn(async () => {});
  expect(await sendRecord(store, "sarten", 10, send)).toBe(false);
  saveName(store, "Ana");
  expect(await sendRecord(store, "sarten", 0, send)).toBe(false);
  expect(send).not.toHaveBeenCalled();
});

test("cada récord se manda una vez, y lo que falla se reintenta", async () => {
  const store = fakeStore();
  saveName(store, "Ana");
  const send = vi.fn(async () => {});
  send.mockRejectedValueOnce(new Error("sin conexión"));
  expect(await sendRecord(store, "sarten", 10, send)).toBe(false);
  expect(await sendRecord(store, "sarten", 10, send)).toBe(true);
  expect(await sendRecord(store, "sarten", 10, send)).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
  await sendRecord(store, "sarten-infinito", 10, send);
  await sendRecord(store, "sarten", 12, send);
  saveName(store, "Leo");
  await sendRecord(store, "sarten", 12, send);
  expect(send).toHaveBeenLastCalledWith("sarten", { name: "Leo", score: 12 });
  expect(send).toHaveBeenCalledTimes(5);
});
