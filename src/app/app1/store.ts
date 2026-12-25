import { create } from "zustand";
import { persist } from "zustand/middleware";

type Task = { id: string; text: string; done: boolean };

type TasksState = {
  tasks: Task[];
  add: (text: string) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
};

export const useTasks = create<TasksState>()(
  persist(
    (set) => ({
      tasks: [],
      add: (text) => set((s) => ({ tasks: [...s.tasks, { id: crypto.randomUUID(), text, done: false }] })),
      toggle: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      remove: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
    }),
    // Se carga tras montar para que el HTML del servidor y el del cliente coincidan.
    { name: "app1:tasks", skipHydration: true },
  ),
);
