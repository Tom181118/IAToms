import { expect, test } from "vitest";
import { levels } from "./levels";
import { frequency, notesAt, STEPS_PER_BAR, totalSteps } from "./song";

const songs = levels.map(({ song }) => song);

test("cada nivel tiene su música", () => expect(new Set(songs).size).toBe(levels.length));

test.each(songs)("cada compás tiene 16 pasos", (song) => {
  for (const bar of song.bars) expect(bar.lead.split(" ")).toHaveLength(STEPS_PER_BAR);
  for (const rhythm of [song.chordRhythm, song.bass, song.kick, song.snare, song.hat, ...(song.toms ?? [])]) expect(rhythm).toHaveLength(STEPS_PER_BAR);
});

test.each(songs)("todas las notas son válidas y audibles", (song) => {
  for (let step = 0; step < totalSteps(song); step++) {
    const { lead, arpeggio, bass } = notesAt(song, step);
    for (const hz of [lead, arpeggio, bass]) if (hz !== null) expect(hz > 60 && hz < 1200).toBe(true);
  }
});

test("la4 son 440 Hz", () => expect(frequency("A4")).toBeCloseTo(440));
