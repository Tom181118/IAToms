import type { Metadata } from "next";
import { AppShell } from "@/shared/ui/app-shell";
import { Game } from "./game";

export const metadata: Metadata = { title: "Cook the Egg" };

export default function Page() {
  return (
    <AppShell title="Cook the Egg">
      <Game />
    </AppShell>
  );
}
