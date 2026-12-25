import { expect, test } from "vitest";
import { createMemoryFile } from "./json-file";
import { createNameStore, isReserved } from "./names";

const [phoneA, phoneB] = ["telefono-a", "telefono-b"];

test("un nombre es de una sola persona, se escriba como se escriba", async () => {
  const store = createNameStore(createMemoryFile());
  expect(await store.claim("José", phoneA)).toEqual({ name: "José", released: [] });
  for (const same of ["José", "jose", "JOSÉ", "Jo se", "José."]) expect(await store.claim(same, phoneB)).toBeNull();
  expect(await store.claim("Josefa", phoneB)).not.toBeNull();
  expect(await store.owns("José", phoneA)).toBe(true);
  expect(await store.owns("José", phoneB)).toBe(false);
  expect(await store.owns("jose", phoneA)).toBe(false);
});

test("si dos lo piden a la vez, solo uno lo consigue", async () => {
  const store = createNameStore(createMemoryFile());
  const all = await Promise.all([phoneA, phoneB].map((phone) => store.claim("Ana", phone)));
  expect(all.filter(Boolean)).toHaveLength(1);
});

test("al cambiar de nombre, el anterior queda libre", async () => {
  const store = createNameStore(createMemoryFile());
  await store.claim("Ana", phoneA);
  expect(await store.claim("Leo", phoneA)).toEqual({ name: "Leo", released: ["Ana"] });
  expect(await store.claim("Ana", phoneB)).not.toBeNull();
  expect(await store.claim("LEO", phoneA)).toEqual({ name: "LEO", released: ["Leo"] });
});

test("quien administra usa el suyo en varios dispositivos", async () => {
  expect(["Tomás", "tomas", "TOMÁS "].every(isReserved)).toBe(true);
  expect(isReserved("Tomasa")).toBe(false);
  const store = createNameStore(createMemoryFile());
  await store.claim("Tomás", phoneA, true);
  expect(await store.claim("tomas", phoneB, true)).toEqual({ name: "Tomás", released: [] });
  expect(await store.claim("Leo", phoneB)).toEqual({ name: "Leo", released: [] });
  expect(await store.owns("Tomás", phoneA)).toBe(true);
});

test("los nombres raros también cuentan", async () => {
  const store = createNameStore(createMemoryFile());
  for (const name of ["constructor", "__proto__", "🍳", "...", "李"]) {
    expect(await store.claim(name, `a-${name}`)).not.toBeNull();
    expect(await store.claim(name, phoneB)).toBeNull();
  }
});
