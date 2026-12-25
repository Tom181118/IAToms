import type { Metadata } from "next";
import { AppShell } from "@/shared/ui/app-shell";
import { Game } from "./game";

export const metadata: Metadata = { title: "Helicóptero" };

export default function Page() {
  return (
    <AppShell title="Helicóptero">
      <Game />
    </AppShell>
  );
}
