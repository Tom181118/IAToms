import Link from "next/link";
import { apps } from "@/shared/apps";

export default function Home() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-semibold">IAToms</h1>
      <p className="mt-2 text-muted">Mis apps y juegos</p>
      <ul className="mt-8 grid gap-3">
        {apps.map((app) => (
          <li key={app.slug}>
            <Link href={`/${app.slug}`} className="block rounded-2xl border border-line bg-panel p-5 transition hover:border-accent">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-medium">{app.name}</span>
                <span className="text-sm text-muted">{app.kind}</span>
              </span>
              <span className="mt-1 block text-muted">{app.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
