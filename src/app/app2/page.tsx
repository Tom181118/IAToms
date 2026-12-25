import type { Metadata } from "next";
import { AppShell } from "@/shared/ui/app-shell";
import { Game } from "./game";

export const metadata: Metadata = { title: "Reflejos" };

export default function Page() {
  return (
    <AppShell title="Reflejos">
      <Game />
    </AppShell>
  );
}
