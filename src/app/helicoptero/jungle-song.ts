import type { Song } from "./song";

/** Tema original de la selva, en la menor: marimba, flauta, tambores y pájaros. */
export const jungleSong: Song = {
  bpm: 160,
  lead: "flute",
  arpeggio: "marimba",
  bass: "x--x--x-x--x--x-",
  kick: "----------------",
  snare: "----------------",
  hat: "xxxxxxxxxxxxxxxx",
  // Cada cuatro compases, un redoble.
  toms: ["B-hmL-hMB-hmLMhm", "B-hmL-hMBmLhMMHH", "B-hmL-hMB-hmLMhm", "BBh-LLh-MMLLHMLB"],
  bars: [
    { root: "A2", chord: ["A4", "C5", "E5"], lead: "A5 - - C6 - - A5 - G5 - E5 - G5 - - -" },
    { root: "A2", chord: ["A4", "C5", "E5"], lead: "A5 - - C6 - - D6 - C6 - A5 - - - - -", bird: true },
    { root: "F2", chord: ["A4", "C5", "F5"], lead: "A5 - - C6 - - A5 - F5 - G5 - A5 - - -" },
    { root: "G2", chord: ["G4", "B4", "D5"], lead: "G5 - - A5 - - G5 - E5 - D5 - - - E5 G5", bird: true },
    { root: "A2", chord: ["A4", "C5", "E5"], lead: "E5 - E5 - G5 - A5 - - A5 - G5 - E5 - -" },
    { root: "C2", chord: ["G4", "C5", "E5"], lead: "G5 - G5 - A5 - C6 - - C6 - A5 - G5 - -" },
    { root: "D2", chord: ["A4", "D5", "F5"], lead: "D6 - - C6 - - A5 - D5 - F5 - A5 - C6 -" },
    { root: "E2", chord: ["G#4", "B4", "E5"], lead: "B5 - - G#5 - - E5 - G#5 - B5 - C6 B5 G#5 E5", bird: true },
  ],
};
