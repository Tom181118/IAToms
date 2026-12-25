import { createHash } from "node:crypto";
import { createBlobFile, createMemoryFile, hasBlob, type JsonFile, updateFile } from "./json-file";

type Registered = { key: string; name: string; /** Huellas de los dispositivos dueños. */ owners: string[] };

/** Nombres que solo puede usar quien administra. */
const RESERVED = ["tomas"];

/** "Tomás", "tomas" y "TOMAS " son el mismo nombre. */
export function nameKey(name: string) {
  const plain = name.normalize("NFKD").toLowerCase();
  return plain.replace(/[^\p{L}\p{N}\p{S}]/gu, "") || plain.trim();
}
export const isReserved = (name: string) => RESERVED.includes(nameKey(name));

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export function createNameStore(file: JsonFile<Registered[]>) {
  return {
    /** Registra el nombre para este dispositivo y suelta el que tuviera antes. `null`: es de otra persona. */
    async claim(typed: string, token: string, admin = false) {
      const key = nameKey(typed);
      const owner = hash(token);
      let result: { name: string; released: string[] } | null = null;
      await updateFile(file, (saved) => {
        const names = saved ?? [];
        const current = names.find((entry) => entry.key === key);
        const isOwner = current?.owners.includes(owner) ?? false;
        if (current && !isOwner && !admin) {
          result = null;
          return null;
        }
        // Con más de un dispositivo se respeta cómo estaba escrito, para que valga en todos.
        const shared = current?.owners.some((other) => other !== owner);
        const entry = { key, name: current && shared ? current.name : typed, owners: isOwner && current ? current.owners : [...(current?.owners ?? []), owner] };
        const released: string[] = current && current.name !== entry.name ? [current.name] : [];
        const others = names.flatMap((other) => {
          if (other.key === key) return [];
          if (!other.owners.includes(owner)) return [other];
          const owners = other.owners.filter((one) => one !== owner);
          if (owners.length > 0) return [{ ...other, owners }];
          released.push(other.name);
          return [];
        });
        result = { name: entry.name, released };
        return [...others, entry];
      });
      return result as { name: string; released: string[] } | null;
    },
    /** El nombre, escrito exactamente así, es de este dispositivo. */
    async owns(name: string, token: string) {
      const names = (await file.read())?.data ?? [];
      return names.some((entry) => entry.name === name && entry.owners.includes(hash(token)));
    },
  };
}

export const nameStore = createNameStore(hasBlob() ? createBlobFile("names/sarten.json") : createMemoryFile());
