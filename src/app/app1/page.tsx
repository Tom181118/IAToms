import type { Metadata } from "next";
import { AppShell } from "@/shared/ui/app-shell";
import { Tasks } from "./tasks";

export const metadata: Metadata = { title: "Tareas" };

export default function Page() {
  return (
    <AppShell title="Tareas">
      <Tasks />
    </AppShell>
  );
}
