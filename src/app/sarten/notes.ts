const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS: Record<string, number> = { "": 0, "#": 1, b: -1 };

/** Frecuencia de una nota como "A4", "F#3" o "Bb2". */
export function frequency(note: string) {
  const match = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!match) throw new Error(`Nota no válida: ${note}`);
  return 440 * 2 ** ((SEMITONES[match[1]] + ACCIDENTALS[match[2]] + (Number(match[3]) + 1) * 12 - 69) / 12);
}
