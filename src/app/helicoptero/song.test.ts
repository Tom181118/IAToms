import { expect, test } from "vitest";
import { bars, frequency, notesAt, STEPS_PER_BAR, TOTAL_STEPS } from "./song";

test("cada compás de la melodía tiene 16 pasos", () => {
  for (const bar of bars) expect(bar.lead.split(" ")).toHaveLength(STEPS_PER_BAR);
});

test("todas las notas son válidas y audibles", () => {
  for (let step = 0; step < TOTAL_STEPS; step++) {
    const { lead, arpeggio, bass } = notesAt(step);
    for (const hz of [lead, arpeggio, bass]) if (hz !== null) expect(hz > 60 && hz < 1200).toBe(true);
  }
});

test("la4 son 440 Hz", () => expect(frequency("A4")).toBeCloseTo(440));
