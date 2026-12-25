import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center gap-2">
        <Link href="/" aria-label="Volver al inicio" className="grid size-11 place-items-center rounded-xl hover:bg-panel">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-semibold">{title}</h1>
      </header>
      {children}
    </main>
  );
}
