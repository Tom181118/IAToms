import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Link2 } from "lucide-react";
import type { ReactNode } from "react";
import type { Duel } from "@/shared/games/duels";
import { cn } from "@/shared/lib/cn";
import { fetchPlayers, sideOf } from "./duels";
import type { Texts } from "./texts";

const LIST = "grid min-h-0 flex-1 touch-pan-y content-start gap-1.5 overflow-y-auto";
const ROW = "flex min-h-12 w-full items-center gap-2 border-2 border-(color:--ink) bg-(color:--paper) px-2 py-1 text-left text-xl leading-5";
const TAP = "hover:bg-(color:--gold-soft) focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#2858a0]";

function Note({ children }: { children: ReactNode }) {
  return <p className="py-2 text-left text-xl leading-5">{children}</p>;
}

/** Retos recibidos, enviados y terminados. */
export function DuelList({ t, me, duels, failed, onAnswer, onShare }: {
  t: Texts;
  me: string;
  duels: readonly Duel[] | undefined;
  failed: boolean;
  onAnswer: (duel: Duel) => void;
  onShare: (duel: Duel) => void;
}) {
  if (!duels) return <div className={LIST}><Note>{failed ? t.duelsError : t.loading}</Note></div>;
  // Primero lo que me toca jugar.
  const sorted = [...duels].sort((a, b) => Number(sideOf(b, me).waiting) - Number(sideOf(a, me).waiting));
  const outcomes = duels.map((duel) => sideOf(duel, me).result?.outcome);
  return (
    <div className={LIST}>
      {duels.length === 0 && <Note>{t.noDuels}</Note>}
      {outcomes.some(Boolean) && (
        <p className="text-left text-xl leading-5">{t.tally(outcomes.filter((it) => it === "won").length, outcomes.filter((it) => it === "lost").length)}</p>
      )}
      <ul className="grid gap-1.5">
        {sorted.map((duel) => {
          const { rival, waiting, result } = sideOf(duel, me);
          if (result) {
            return (
              <li key={duel.id} className={ROW}>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{t.duelResult[result.outcome](rival ?? "")}</span>
                <span className={cn("text-2xl tabular-nums", result.outcome === "won" && "text-(color:--accent)")}>{result.mine}-{result.theirs}</span>
              </li>
            );
          }
          return (
            <li key={duel.id}>
              <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => (waiting ? onAnswer(duel) : onShare(duel))} className={cn(ROW, TAP, waiting && "bg-(color:--gold)")}>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{waiting ? t.challengedBy(rival ?? "") : rival ? t.waitingFor(rival) : t.waitingLink}</span>
                <span className="flex items-center gap-1">{waiting ? <>{t.play} <ChevronRight size={20} aria-hidden="true" /></> : <><Link2 size={18} aria-hidden="true" /> {t.link}</>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Elegir a quién retar: alguien del ranking, o cualquiera con un enlace. */
export function RivalPicker({ t, me, onPick }: { t: Texts; me: string; onPick: (rival: string | null) => void }) {
  const players = useQuery({ queryKey: ["duel-players"], queryFn: fetchPlayers });
  const rivals = players.data?.filter((player) => player !== me);
  const option = (key: string, rival: string | null, label: ReactNode, className?: string) => (
    <button key={key} type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => onPick(rival)} className={cn(ROW, TAP, className)}>
      <span className="flex min-w-0 flex-1 items-center gap-2 [overflow-wrap:anywhere]">{label}</span>
      <ChevronRight size={20} aria-hidden="true" />
    </button>
  );
  return (
    <div className={LIST}>
      {option("link", null, <><Link2 size={20} aria-hidden="true" /> {t.byLink}</>, "bg-(color:--gold)")}
      <Note>{!rivals ? (players.isError ? t.duelsError : t.loading) : rivals.length ? t.fromRanking : t.noRivals}</Note>
      {rivals?.map((rival) => option(`@${rival}`, rival, rival))}
    </div>
  );
}
