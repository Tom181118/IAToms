import type { Stats, Visit } from "@/shared/games/stats";
import { createBlobFile, createMemoryFile, hasBlob, type JsonFile, updateFile } from "./json-file";

const KEEP_DAYS = 90;
const EMPTY: Stats = { players: 0, days: {}, countries: {}, platforms: {} };

/** Día del calendario en la zona horaria de quien juega. */
export function dayIn(timeZone: string | null, now = new Date()) {
  const format = (zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  try {
    return format(timeZone || "UTC");
  } catch {
    return format("UTC");
  }
}

/** Solo guarda sumas: nada de cada visita por separado. */
export function createStatsStore(file: JsonFile<Stats>) {
  return {
    async read() {
      return (await file.read())?.data ?? EMPTY;
    },
    async add({ first, platform }: Visit, country: string, day: string) {
      await updateFile(file, (saved) => {
        const stats = saved ?? EMPTY;
        const { visits, news } = stats.days[day] ?? { visits: 0, news: 0 };
        const days = Object.entries({ ...stats.days, [day]: { visits: visits + 1, news: news + Number(first) } })
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-KEEP_DAYS);
        return {
          players: stats.players + Number(first),
          days: Object.fromEntries(days),
          countries: first ? { ...stats.countries, [country]: (stats.countries[country] ?? 0) + 1 } : stats.countries,
          platforms: first ? { ...stats.platforms, [platform]: (stats.platforms[platform] ?? 0) + 1 } : stats.platforms,
        };
      });
    },
  };
}

export const statsStore = createStatsStore(hasBlob() ? createBlobFile("stats/sarten.json") : createMemoryFile());
