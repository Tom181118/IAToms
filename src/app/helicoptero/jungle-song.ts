import type { Song } from "./song";

/** Tema original de la selva, en la menor: una melodía de flauta sobre marimba y tambores. */
export const jungleSong: Song = {
  bpm: 124,
  lead: "flute",
  arpeggio: "marimba",
  chordRhythm: "0--1--2-0--1--2-",
  bass: "x-----x-x-----x-",
  kick: "----------------",
  snare: "----------------",
  hat: "x-x-x-x-x-x-x-x-",
  // Cada cuatro compases, un redoble.
  toms: ["B--hL-h-B-h-L-hh", "B--hL-h-B-h-L-hh", "B--hL-h-B-h-L-hh", "B--hL-h-B-L-MMHH"],
  bars: [
    { root: "A2", chord: ["A3", "C4", "E4"], lead: "A4 - - C5 - - E5 - - - D5 - C5 - - -" },
    { root: "F2", chord: ["A3", "C4", "F4"], lead: "A4 - - C5 - - D5 - - - C5 - A4 - - -" },
    { root: "C2", chord: ["G3", "C4", "E4"], lead: "G4 - - C5 - - E5 - - - G5 - E5 - - -" },
    { root: "G2", chord: ["G3", "B3", "D4"], lead: "D5 - - - E5 - D5 - B4 - - - G4 - - -" },
    { root: "A2", chord: ["A3", "C4", "E4"], lead: "A5 - - G5 - - E5 - - - D5 - E5 - - -" },
    { root: "F2", chord: ["A3", "C4", "F4"], lead: "F5 - - E5 - - C5 - - - D5 - C5 - - -" },
    { root: "C2", chord: ["G3", "C4", "E4"], lead: "E5 - - G5 - - E5 - D5 - C5 - D5 - - -" },
    { root: "G2", chord: ["G3", "B3", "D4"], lead: "E5 - - D5 - - B4 - G4 - B4 - D5 - - -" },
  ],
};
