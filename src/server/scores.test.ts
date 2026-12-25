import { expect, test } from "vitest";
import type { ScoreEntry } from "@/shared/games/config";
import { createFileStore, type ScoreFiles } from "./scores";

function fakeFiles() {
  let file: { entries: ScoreEntry[]; etag: string } | null = null;
  let writes = 0;
  const files: ScoreFiles = {
    async read() {
      return file && structuredClone(file);
    },
    async write(_game, entries, etag) {
      if ((file?.etag ?? null) !== etag) return false;
      file = { entries, etag: String(++writes) };
      return true;
    },
  };
  return { files, writes: () => writes };
}

test("los puntajes siguen ahí para otro servidor", async () => {
  const { files } = fakeFiles();
  await createFileStore(files).save("sarten", { name: "Ana", score: 10 });
  expect(await createFileStore(files).top("sarten")).toEqual([{ name: "Ana", score: 10 }]);
});

test("solo escribe cuando el puntaje mejora", async () => {
  const { files, writes } = fakeFiles();
  const store = createFileStore(files);
  for (const score of [10, 5, 10, 12]) await store.save("sarten", { name: "Ana", score });
  expect(await store.top("sarten")).toEqual([{ name: "Ana", score: 12 }]);
  expect(writes()).toBe(2);
});

test("no pierde puntajes guardados a la vez", async () => {
  const { files } = fakeFiles();
  const store = createFileStore(files);
  const entries = [4, 3, 2, 1].map((score) => ({ name: `J${score}`, score }));
  await Promise.all(entries.map((entry) => store.save("sarten", entry)));
  expect(await store.top("sarten")).toEqual(entries);
});

test("conserva los 100 mejores y no escribe los que no entran", async () => {
  const { files, writes } = fakeFiles();
  const store = createFileStore(files);
  for (let score = 1; score <= 101; score++) await store.save("sarten", { name: `J${score}`, score });
  await store.save("sarten", { name: "Tarde", score: 1 });
  expect(writes()).toBe(101);
  expect((await files.read("sarten"))?.entries).toHaveLength(100);
});

test("avisa si nunca consigue guardar", async () => {
  const store = createFileStore({ read: async () => null, write: async () => false });
  await expect(store.save("sarten", { name: "Ana", score: 1 })).rejects.toThrow();
}, 15_000);
