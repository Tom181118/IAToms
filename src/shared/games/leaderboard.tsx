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

/** Ranking reutilizable. Pasa `score` al terminar la partida, o `null` si no hay nada que guardar. */
export function Leaderboard({ game, score }: { game: GameId; score: number | null }) {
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
    <section className="grid gap-3">
      <h2 className="text-lg font-medium">Ranking</h2>
      {score !== null && !saved && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) save.mutate({ name: name.trim(), score });
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Tu nombre" aria-label="Tu nombre" />
          <Button type="submit" disabled={save.isPending}>Guardar</Button>
        </form>
      )}
      {save.isError && <p role="alert">No se pudo guardar. Inténtalo de nuevo.</p>}
      {ranking.isError && <p role="alert">No se pudo cargar el ranking.</p>}
      {ranking.data?.scores.length === 0 && <p className="text-muted">Aún no hay puntajes.</p>}
      <ol className="grid gap-1">
        {ranking.data?.scores.map((entry, i) => (
          <li key={entry.name} className="flex justify-between gap-3 rounded-lg bg-panel px-4 py-2">
            <span className="min-w-0 break-words">{i + 1}. {entry.name}</span>
            <span className="tabular-nums">{entry.score}</span>
          </li>
        ))}
      </ol>
      {ranking.data?.persistent === false && (
        <p className="text-sm text-muted">Ranking temporal: falta conectar la base de datos.</p>
      )}
    </section>
  );
}
