import { expect, test } from "vitest";
import { LAST_LEVEL, newsFor } from "./levels";
import { newsText, readLang, saveLang, texts } from "./texts";

/** Todos los textos de un idioma, con las funciones ya resueltas. */
function flatten(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, value("2")]];
  return Object.entries(value as object).flatMap(([key, child]) => flatten(child, `${path}.${key}`));
}

test("todo está traducido", () => {
  const es = new Map(flatten(texts.es));
  const en = new Map(flatten(texts.en));
  expect([...en.keys()]).toEqual([...es.keys()]);
  for (const [key, text] of en) {
    expect(text.trim()).not.toBe("");
    // Nada en inglés se quedó igual que en español, ni con letras que solo usa el español.
    expect(text, key).not.toBe(es.get(key));
    expect(text, key).not.toMatch(/[áéíóúñ¡¿]/i);
  }
});

test("las novedades de cada nivel salen en los dos idiomas", () => {
  const all = Array.from({ length: LAST_LEVEL }, (_, i) => newsFor(i + 1)).filter((news) => news !== null);
  expect(all.map((news) => newsText(texts.en, news))).toEqual([
    "New: scrambled egg",
    "Careful: the heat goes up and down",
    "Now with 2 pans!",
    "New: omelette",
    "Now with 3 pans!",
    "Now with 4 pans!",
  ]);
  expect(newsText(texts.es, all[0])).toBe("Nuevo: huevo revuelto");
});

test("el idioma se recuerda y por defecto es español", () => {
  const data = new Map<string, string>();
  const store = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
  expect(readLang(store)).toBe("es");
  saveLang(store, "en");
  expect(readLang(store)).toBe("en");
});
