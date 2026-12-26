/** Cada compás tiene 16 pasos; "-" es silencio. */
export const STEPS_PER_BAR = 16;

type Bar = { root: string; chord: [string, string, string]; lead: string };

export type Song = {
  bpm: number;
  bars: Bar[];
  /** Timbres. */
  lead: "pulse" | "flute";
  arpeggio: "buzzy" | "marimba";
  /** Qué nota del acorde (0, 1 o 2) suena en cada paso. */
  chordRhythm: string;
  /** Ritmos de un compás: "x" suena. */
  bass: string;
  kick: string;
  snare: string;
  hat: string;
  /** Tambores, un ritmo por compás que se va turnando: enorme (B), grave (L), medio (M) y agudo (H). En minúscula, golpe suave. */
  toms?: string[];
};

/** Tema original de la ciudad, en mi menor. */
export const citySong: Song = {
  bpm: 156,
  lead: "pulse",
  arpeggio: "buzzy",
  chordRhythm: "0120120120120120",
  bass: "x-xxx-xxx-xxx-xx",
  kick: "x--x--x-x--x--x-",
  snare: "----x-------x--x",
  hat: "x-x-x-x-x-x-x-x-",
  bars: [
    { root: "E2", chord: ["E4", "G4", "B4"], lead: "E5 - - E5 G5 - B5 - A5 - G5 - F#5 - G5 -" },
    { root: "E2", chord: ["E4", "G4", "B4"], lead: "E5 - - - B4 - D5 - E5 - - - - - - -" },
    { root: "C2", chord: ["E4", "G4", "C5"], lead: "C5 - - C5 E5 - G5 - F#5 - E5 - D5 - E5 -" },
    { root: "D2", chord: ["D4", "F#4", "A4"], lead: "F#5 - - - A5 - F#5 - D5 - - - - - - -" },
    { root: "E2", chord: ["E4", "G4", "B4"], lead: "B5 - - B5 A5 - G5 - A5 - - A5 G5 - F#5 -" },
    { root: "G2", chord: ["D4", "G4", "B4"], lead: "G5 - F#5 - G5 - A5 - B5 - - - D6 - - -" },
    { root: "A2", chord: ["E4", "A4", "C5"], lead: "C6 - - B5 - - A5 - E5 - A5 - C6 - A5 -" },
    { root: "B2", chord: ["D#4", "F#4", "B4"], lead: "B5 - - F#5 - - D#5 - F#5 G5 A5 B5 C6 B5 A5 F#5" },
  ],
};

export const totalSteps = (song: Song) => song.bars.length * STEPS_PER_BAR;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function frequency(note: string) {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) throw new Error(`Nota no válida: ${note}`);
  const midi = SEMITONES[match[1]] + (match[2] ? 1 : 0) + (Number(match[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

const TOMS: Record<string, number> = { B: 72, L: 110, M: 165, H: 240 };

export type StepNotes = {
  lead: number | null;
  arpeggio: number | null;
  bass: number | null;
  tom: { hz: number; soft: boolean } | null;
  kick: boolean;
  snare: boolean;
  hat: boolean;
};

export function notesAt(song: Song, step: number): StepNotes {
  const barIndex = Math.floor(step / STEPS_PER_BAR);
  const bar = song.bars[barIndex % song.bars.length];
  const i = step % STEPS_PER_BAR;
  const lead = bar.lead.split(" ")[i];
  const tom = song.toms?.[barIndex % song.toms.length][i] ?? "-";
  const tomHz = TOMS[tom.toUpperCase()];
  return {
    lead: lead === "-" ? null : frequency(lead),
    arpeggio: song.chordRhythm[i] === "-" ? null : frequency(bar.chord[Number(song.chordRhythm[i])]),
    bass: song.bass[i] === "x" ? frequency(bar.root) * (i % 4 === 3 ? 2 : 1) : null,
    tom: tomHz ? { hz: tomHz, soft: tom !== tom.toUpperCase() } : null,
    kick: song.kick[i] === "x",
    snare: song.snare[i] === "x",
    hat: song.hat[i] === "x",
  };
}
