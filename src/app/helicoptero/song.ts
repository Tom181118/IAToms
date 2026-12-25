/** Tema original en mi menor. Cada compás tiene 16 pasos; "-" es silencio. */
export const BPM = 156;
export const STEPS_PER_BAR = 16;

type Bar = { root: string; chord: [string, string, string]; lead: string };

export const bars: Bar[] = [
  { root: "E2", chord: ["E4", "G4", "B4"], lead: "E5 - - E5 G5 - B5 - A5 - G5 - F#5 - G5 -" },
  { root: "E2", chord: ["E4", "G4", "B4"], lead: "E5 - - - B4 - D5 - E5 - - - - - - -" },
  { root: "C2", chord: ["E4", "G4", "C5"], lead: "C5 - - C5 E5 - G5 - F#5 - E5 - D5 - E5 -" },
  { root: "D2", chord: ["D4", "F#4", "A4"], lead: "F#5 - - - A5 - F#5 - D5 - - - - - - -" },
  { root: "E2", chord: ["E4", "G4", "B4"], lead: "B5 - - B5 A5 - G5 - A5 - - A5 G5 - F#5 -" },
  { root: "G2", chord: ["D4", "G4", "B4"], lead: "G5 - F#5 - G5 - A5 - B5 - - - D6 - - -" },
  { root: "A2", chord: ["E4", "A4", "C5"], lead: "C6 - - B5 - - A5 - E5 - A5 - C6 - A5 -" },
  { root: "B2", chord: ["D#4", "F#4", "B4"], lead: "B5 - - F#5 - - D#5 - F#5 G5 A5 B5 C6 B5 A5 F#5" },
];

export const TOTAL_STEPS = bars.length * STEPS_PER_BAR;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function frequency(note: string) {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) throw new Error(`Nota no válida: ${note}`);
  const midi = SEMITONES[match[1]] + (match[2] ? 1 : 0) + (Number(match[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

const GALLOP = "x-xxx-xxx-xxx-xx";
const KICK = "x--x--x-x--x--x-";
const SNARE = "----x-------x--x";

export type StepNotes = {
  lead: number | null;
  arpeggio: number;
  bass: number | null;
  kick: boolean;
  snare: boolean;
  hat: boolean;
};

export function notesAt(step: number): StepNotes {
  const bar = bars[Math.floor(step / STEPS_PER_BAR) % bars.length];
  const i = step % STEPS_PER_BAR;
  const lead = bar.lead.split(" ")[i];
  return {
    lead: lead === "-" ? null : frequency(lead),
    arpeggio: frequency(bar.chord[i % 3]),
    bass: GALLOP[i] === "x" ? frequency(bar.root) * (i % 4 === 3 ? 2 : 1) : null,
    kick: KICK[i] === "x",
    snare: SNARE[i] === "x",
    hat: i % 2 === 0,
  };
}
