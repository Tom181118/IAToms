"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { GameId, ScoresResponse } from "./config";

async function request(url: string, init?: RequestInit): Promise<ScoresResponse> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const TEXTS = {
  es: {
    title: "Ranking", name: "Tu nombre", save: "Guardar", saveError: "No se pudo guardar. Inténtalo de nuevo.",
    loadError: "No se pudo cargar el ranking.", empty: "Aún no hay puntajes.", temporary: "Ranking temporal: falta conectar la base de datos.",
  },
  en: {
    title: "Leaderboard", name: "Your name", save: "Save", saveError: "Couldn't save. Please try again.",
    loadError: "Couldn't load the leaderboard.", empty: "No scores yet.", temporary: "Temporary leaderboard: the database isn't connected yet.",
  },
};

/** Ranking reutilizable. Pasa `score` al terminar la partida, o `null` si no hay nada que guardar. `me` resalta la fila de ese nombre. */
export function Leaderboard({ game, score, me, lang = "es" }: { game: GameId; score: number | null; me?: string; lang?: keyof typeof TEXTS }) {
  const t = TEXTS[lang];
  const url = `/api/games/${game}/scores`;
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [lastScore, setLastScore] = useState(score);
  if (score !== lastScore) {
    setLastScore(score);
    setSaved(false);
  }

  const ranking = useQuery({ queryKey: ["scores", game], queryFn: () => request(url) });
  const save = useMutation({
    mutationFn: (entry: { name: string; score: number }) =>
      request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(["scores", game], data);
      setSaved(true);
    },
  });

  return (
    <section lang={lang} className="grid gap-3">
      <h2 className="text-lg font-medium">{t.title}</h2>
      {score !== null && !saved && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) save.mutate({ name: name.trim(), score });
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={t.name} aria-label={t.name} />
          <Button type="submit" disabled={save.isPending}>{t.save}</Button>
        </form>
      )}
      {save.isError && <p role="alert">{t.saveError}</p>}
      {ranking.isError && <p role="alert">{t.loadError}</p>}
      {ranking.data?.scores.length === 0 && <p className="text-muted">{t.empty}</p>}
      <ol className="grid gap-1">
        {ranking.data?.scores.map((entry, i) => (
          <li key={entry.name} aria-current={entry.name === me || undefined} className="flex justify-between gap-3 rounded-lg bg-panel px-4 py-2 aria-[current]:bg-accent aria-[current]:text-bg">
            <span className="min-w-0 break-words">{i + 1}. {entry.name}</span>
            <span className="tabular-nums">{entry.score}</span>
          </li>
        ))}
      </ol>
      {ranking.data?.persistent === false && (
        <p className="text-sm text-muted">{t.temporary}</p>
      )}
    </section>
  );
}
