"use client";

import { Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useTasks } from "./store";

export function Tasks() {
  const { tasks, add, toggle, remove } = useTasks();
  const [text, setText] = useState("");

  useEffect(() => {
    void useTasks.persist.rehydrate();
  }, []);

  return (
    <>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          add(text.trim());
          setText("");
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nueva tarea" aria-label="Nueva tarea" />
        <Button type="submit">
          <Plus size={18} /> Añadir
        </Button>
      </form>
      <ul className="grid gap-2">
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <motion.li
              key={task.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 rounded-xl border border-line bg-panel pl-4"
            >
              <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3">
                <input type="checkbox" checked={task.done} onChange={() => toggle(task.id)} className="size-5 accent-accent" />
                <span className={cn("min-w-0 break-words", task.done && "text-muted line-through")}>{task.text}</span>
              </label>
              <button type="button" onClick={() => remove(task.id)} aria-label={`Borrar ${task.text}`} className="grid size-12 place-items-center text-muted hover:text-ink">
                <Trash2 size={18} />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
