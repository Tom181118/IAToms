import { type ComponentProps, type FormEvent, useState } from "react";
import { NAME_LENGTH, type NameProblem, readKey, registerName, saveKey, suggestedName } from "@/shared/games/player";
import { checkKey } from "./admin";
import { DIMMED, PixelButton } from "./menu";

const PROBLEMS: Record<NameProblem, string> = {
  taken: "Ese nombre ya es de otra persona. Elige otro.",
  reserved: "Ese nombre es de quien administra. Elige otro o escribe la clave.",
  invalid: "Ese nombre no sirve. Prueba con otro.",
  offline: "No se pudo comprobar. Revisa tu conexión.",
};

/** Letra de 16 px: con menos, el iPhone acerca la pantalla. `select-text`: sin esto no deja escribir. */
function Field(props: ComponentProps<"input">) {
  return (
    <input
      required
      spellCheck={false}
      enterKeyHint="done"
      onPointerDown={(event) => event.stopPropagation()}
      className="min-h-12 w-full min-w-0 touch-auto border-4 border-white bg-black px-2 text-center text-base text-white select-text placeholder:text-[#bcbcbc] focus-visible:border-[#f8b800] focus-visible:outline-none"
      {...props}
    />
  );
}

const Problem = ({ children }: { children: string }) => <p role="alert" className="text-[10px] leading-5 text-[#f8b800]">{children}</p>;

export function NameScreen({ onSaved, onBack }: { onSaved: (name: string) => void; onBack: () => void }) {
  const [state, setState] = useState<NameProblem | "saving" | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    const form = new FormData(event.currentTarget);
    const key = form.get("key");
    if (key) saveKey(localStorage, String(key));
    setState("saving");
    const result = await registerName(localStorage, String(form.get("name")));
    if ("error" in result) setState(result.error);
    else onSaved(result.name);
  }

  return (
    <form className={DIMMED} onSubmit={submit}>
      <h2 className="text-sm">Tu nombre</h2>
      <div className="grid min-h-0 flex-1 touch-pan-y content-start gap-3 overflow-y-auto">
        <p className="text-[10px] leading-5">Tus récords saldrán en el ranking con este nombre. Lo verá todo el mundo: puede ser un apodo.</p>
        <Field name="name" aria-label="Tu nombre" placeholder="Nombre" defaultValue={suggestedName(localStorage)} maxLength={NAME_LENGTH} autoComplete="nickname" autoCapitalize="words" />
        {state && state !== "saving" && <Problem>{PROBLEMS[state]}</Problem>}
        {state === "reserved" && <Field name="key" type="password" required={false} aria-label="Clave de administrador" placeholder="Clave" autoComplete="current-password" />}
        <PixelButton type="submit">{state === "saving" ? "Comprobando…" : "Guardar"}</PixelButton>
      </div>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </form>
  );
}

export function AdminScreen({ admin, onChange, onBack }: { admin: boolean; onChange: (on: boolean) => void; onBack: () => void }) {
  const [state, setState] = useState<"checking" | "wrong" | "offline" | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (admin) return onChange(false);
    if (state === "checking") return;
    const key = String(new FormData(event.currentTarget).get("key")).trim();
    setState("checking");
    try {
      if (!(await checkKey(key))) return setState("wrong");
    } catch {
      return setState("offline");
    }
    saveKey(localStorage, key);
    setState(null);
    onChange(true);
  }

  return (
    <form className={DIMMED} onSubmit={submit}>
      <h2 className="text-sm">Administrador</h2>
      <div className="grid min-h-0 flex-1 touch-pan-y content-start gap-3 overflow-y-auto">
        <p className="text-[10px] leading-5">
          {admin
            ? "Tienes todos los niveles, naves y power ups. Estas partidas no cuentan para el ranking."
            : "Con la clave se desbloquea todo para hacer pruebas."}
        </p>
        {!admin && <Field name="key" type="password" aria-label="Clave de administrador" placeholder="Clave" defaultValue={readKey(localStorage)} autoComplete="current-password" autoCapitalize="none" />}
        {state === "wrong" && <Problem>Esa clave no es correcta.</Problem>}
        {state === "offline" && <Problem>{PROBLEMS.offline}</Problem>}
        <PixelButton type="submit">{admin ? "Volver a lo normal" : state === "checking" ? "Comprobando…" : "Desbloquear todo"}</PixelButton>
      </div>
      <PixelButton className="shrink-0" onClick={onBack}>Volver</PixelButton>
    </form>
  );
}
