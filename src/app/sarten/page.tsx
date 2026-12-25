import type { Metadata } from "next";
import { AppShell } from "@/shared/ui/app-shell";
import { Game } from "./game";

export const metadata: Metadata = { title: "Sartén Caliente" };

export default function Page() {
  return (
    <AppShell title="Sartén Caliente">
      <Game />
    </AppShell>
  );
}
