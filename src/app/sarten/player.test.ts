import { expect, test, vi } from "vitest";
import { readName, registerName, sendRecord, suggestedName } from "./player";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

const accept = async ({ name }: { name: string }) => ({ name });
const saveName = (store: ReturnType<typeof fakeStore>, name: string) => registerName(store, name, accept);

test("el nombre se recuerda limpio, y uno vacío no vale", async () => {
  const store = fakeStore();
  expect(await saveName(store, "   ")).toEqual({ error: "invalid" });
  expect(readName(store)).toBe("");
  expect(await saveName(store, "  Ana   María  ")).toEqual({ name: "Ana María" });
  expect(readName(store)).toBe("Ana María");
  await saveName(store, "x".repeat(50));
  expect(readName(store)).toHaveLength(20);
});

test("el nombre de antes del reinicio solo se propone: hay que confirmarlo", async () => {
  const store = fakeStore();
  store.setItem("sarten:nombre", "Ana");
  store.setItem("sarten:nombre-pedido", "1");
  const send = vi.fn(async () => {});
  expect(readName(store)).toBe("");
  expect(suggestedName(store)).toBe("Ana");
  expect(await sendRecord(store, "sarten", 10, send)).toBe(false);
  await saveName(store, "Leo");
  expect(suggestedName(store)).toBe("Leo");
});

test("sin nombre o sin puntos no se manda nada", async () => {
  const store = fakeStore();
  const send = vi.fn(async () => {});
  expect(await sendRecord(store, "sarten", 10, send)).toBe(false);
  await saveName(store, "Ana");
  expect(await sendRecord(store, "sarten", 0, send)).toBe(false);
  expect(send).not.toHaveBeenCalled();
});

test("cada récord se manda una vez, y lo que falla se reintenta", async () => {
  const store = fakeStore();
  await saveName(store, "Ana");
  const send = vi.fn(async () => {});
  send.mockRejectedValueOnce(new Error("sin conexión"));
  expect(await sendRecord(store, "sarten", 10, send)).toBe(false);
  expect(await sendRecord(store, "sarten", 10, send)).toBe(true);
  expect(await sendRecord(store, "sarten", 10, send)).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
  await sendRecord(store, "sarten-infinito", 10, send);
  await sendRecord(store, "sarten", 12, send);
  await saveName(store, "Leo");
  await sendRecord(store, "sarten", 12, send);
  expect(send).toHaveBeenLastCalledWith("sarten", { name: "Leo", score: 12, token: expect.any(String) });
  expect(send).toHaveBeenCalledTimes(5);
});

test("si el nombre es de otra persona o no hay conexión, no se guarda", async () => {
  const store = fakeStore();
  const tokens: string[] = [];
  expect(await registerName(store, "Ana", async ({ token }) => (tokens.push(token), { error: "taken" as const }))).toEqual({ error: "taken" });
  expect(await registerName(store, "Ana", async () => Promise.reject(new Error()))).toEqual({ error: "offline" });
  expect(readName(store)).toBe("");
  await registerName(store, "Leo", async ({ name, token }) => (tokens.push(token), { name }));
  expect(readName(store)).toBe("Leo");
  expect(tokens[0]).toHaveLength(48);
  expect(tokens[1]).toBe(tokens[0]);
});
