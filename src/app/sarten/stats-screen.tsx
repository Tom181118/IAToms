import { useQuery } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useState } from "react";
import { readKey, saveKey } from "@/shared/games/player";
import { fetchStats, lastDays } from "./stats";
import type { Lang, Texts } from "./texts";

const FIELD =
  "min-h-12 w-full min-w-0 touch-auto border-2 border-(color:--ink) bg-white px-3 text-center text-2xl select-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2858a0]";

function Rows({ title, rows }: { title: string; rows: readonly (readonly [string, ReactNode])[] }) {
  if (rows.length === 0) return null;
  return (
    <section className="grid gap-1">
      <h3 className="text-2xl leading-6 text-(color:--accent)">{title}</h3>
      <dl className="grid gap-1">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 border-2 border-(color:--ink) bg-(color:--gold-soft) px-2 py-1 leading-5">
            <dt>{label}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const byCount = <T extends string>(counts: Partial<Record<T, number>>) => (Object.entries(counts) as [T, number][]).sort((a, b) => b[1] - a[1]);

/** Cuánta gente juega. Pide la clave la primera vez y la recuerda en este dispositivo. */
export function StatsScreen({ t, lang, submit }: { t: Texts; lang: Lang; submit: ReactNode }) {
  const [key, setKey] = useState(() => readKey(localStorage));
  const query = useQuery({ queryKey: ["stats", key], queryFn: () => fetchStats(key), enabled: key !== "" });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("key")).trim();
    saveKey(localStorage, typed);
    setKey(typed);
    if (typed === key) void query.refetch();
  }

  if (!key || query.data === null) {
    return (
      <form className="grid content-start gap-3" onSubmit={onSubmit}>
        <p className="leading-5">{t.statsKeyWhy}</p>
        {/* Para que el gestor de contraseñas sepa qué guarda. */}
        <input type="text" name="username" autoComplete="username" defaultValue="Cook It admin" hidden readOnly />
        <input name="key" type="password" required autoComplete="current-password" aria-label={t.statsKey} placeholder={t.statsKey} onPointerDown={(event) => event.stopPropagation()} className={FIELD} />
        {query.data === null && !query.isFetching && <p role="alert" className="leading-5 text-(color:--accent)">{t.statsWrongKey}</p>}
        {submit}
      </form>
    );
  }
  if (!query.data) return <p>{query.isError ? t.statsError : t.loading}</p>;

  const { stats, named } = query.data;
  const week = lastDays(query.data, 7);
  const country = new Intl.DisplayNames([lang], { type: "region" });
  const date = new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div className="grid gap-3">
      <Rows title={t.statsPlayers} rows={[[t.statsTotal, stats.players], [t.statsNamed, named], [t.statsToday, week[0].visits]]} />
      <Rows title={t.statsWeek} rows={week.map(({ day, visits, news }) => [date.format(new Date(day)), <>{visits}{news > 0 && ` (${t.statsNew(news)})`}</>] as const)} />
      <Rows title={t.statsCountries} rows={byCount(stats.countries).map(([code, count]) => [code === "??" ? t.statsUnknown : (country.of(code) ?? code), count] as const)} />
      <Rows title={t.statsPlatforms} rows={byCount(stats.platforms).map(([id, count]) => [t.statsPlatform[id], count] as const)} />
      <p className="text-base leading-4">{t.statsNote}</p>
    </div>
  );
}
