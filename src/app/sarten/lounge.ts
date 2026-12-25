import { frequency } from "./notes";

/**
 * Jazz de salón original para el modo infinito: piano eléctrico, contrabajo caminante y escobillas.
 * Dieciséis compases en fa mayor; cada uno tiene su acorde, cuatro negras de bajo y ocho corcheas de melodía ("-" es silencio).
 */
const CHORDS = {
  Gm9: "F3 A3 Bb3 D4", C13: "E3 A3 Bb3 D4", Fmaj9: "E3 G3 A3 C4", D7b9: "F#3 A3 C4 Eb4",
  Bbmaj9: "D3 F3 A3 C4", Eb9: "Db3 F3 G3 Bb3", Am9: "G3 B3 C4 E4", C9sus: "F3 A3 Bb3 D4",
};
const SCORE: [keyof typeof CHORDS, string, string][] = [
  ["Gm9", "G2 A2 Bb2 B2", "- D5 F5 A5 - F5 D5 -"],
  ["C13", "C3 Bb2 G2 E2", "E5 - D5 C5 - A4 - -"],
  ["Fmaj9", "F2 A2 C3 E3", "- C5 E5 G5 - E5 C5 -"],
  ["D7b9", "D3 C3 A2 Ab2", "Eb5 - C5 A4 - F#4 - -"],
  ["Gm9", "G2 Bb2 D3 Db3", "- Bb4 D5 F5 A5 - G5 F5"],
  ["C13", "C3 G2 E2 C3", "E5 - - G5 - A4 - C5"],
  ["Fmaj9", "F2 G2 A2 C3", "A4 - - - - C5 D5 E5"],
  ["Fmaj9", "F2 D3 C3 A2", "G5 - E5 - C5 - - -"],
  ["Bbmaj9", "Bb2 D3 F3 E3", "D5 - - F5 - A5 - -"],
  ["Eb9", "Eb3 Db3 Bb2 G2", "G5 - F5 Db5 - Bb4 - -"],
  ["Am9", "A2 C3 E3 Eb3", "C5 - - E5 - G5 - -"],
  ["D7b9", "D3 C3 A2 Ab2", "F#5 - Eb5 C5 - A4 - -"],
  ["Gm9", "G2 A2 Bb2 B2", "- Bb4 D5 F5 - D5 A5 -"],
  ["C13", "C3 E3 G3 E3", "G5 - E5 D5 - Bb4 - -"],
  ["Fmaj9", "F3 C3 A2 F2", "A4 - C5 - E5 - G5 -"],
  ["C9sus", "C3 Bb2 A2 Ab2", "F5 - D5 - C5 - - -"],
];

const toHz = (notes: string) => notes.split(" ").map((note) => (note === "-" ? null : frequency(note)));
export const bars = SCORE.map(([chord, bass, melody]) => ({ chord: toHz(CHORDS[chord]), bass: toHz(bass), melody: toHz(melody) }));
export const LOUNGE_STEPS = bars.length * 8;

/** Lo que dura cada corchea. Van con swing: la primera del par es más larga, y se igualan al acelerar. */
export function swingSeconds(step: number, bpm: number) {
  const long = Math.max(0.54, 0.64 - Math.max(0, bpm - 100) / 1000);
  return (60 / bpm) * (step % 2 === 0 ? long : 1 - long);
}

export function createLounge(ctx: BaseAudioContext, out: AudioNode) {
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 3200;
  warm.connect(out);
  const brushes = ctx.createBiquadFilter();
  brushes.type = "highpass";
  brushes.frequency.value = 5000;
  brushes.connect(out);
  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = air.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function envelope(to: AudioNode, time: number, attack: number, length: number, volume: number) {
    const gain = ctx.createGain();
    // En silencio desde el principio: si no, la primera muestra sale a todo volumen y chasquea.
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    gain.connect(to);
    return gain;
  }

  function voice(type: OscillatorType, hz: number, time: number, attack: number, length: number, volume: number) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = hz;
    osc.connect(envelope(warm, time, attack, length, volume));
    osc.start(time);
    osc.stop(time + length);
  }

  /** Piano eléctrico: cuerpo redondo y un golpe brillante que se apaga enseguida. */
  function piano(hz: number, time: number, length: number, volume: number) {
    voice("sine", hz, time, 0.006, length, volume);
    voice("triangle", hz, time, 0.006, length * 0.7, volume * 0.35);
    voice("sine", hz * 4, time, 0.003, 0.12, volume * 0.22);
  }

  function brush(time: number, attack: number, length: number, volume: number) {
    const source = ctx.createBufferSource();
    source.buffer = air;
    source.connect(envelope(brushes, time, attack, length, volume));
    source.start(time, Math.random() * 0.5);
    source.stop(time + length);
  }

  return {
    piano,
    play(step: number, time: number, bpm: number) {
      const beat = 60 / bpm;
      const bar = Math.floor(step / 8);
      const at = step % 8;
      const { chord, bass, melody } = bars[bar];
      const note = melody[at];
      if (note) piano(note, time, Math.max(0.35, beat * 1.3), 0.15);
      // Acordes a contratiempo, distintos en compases pares e impares
      const hits = bar % 2 === 0 ? [0, 3] : [1, 4];
      if (hits.includes(at)) for (const hz of chord) if (hz) piano(hz, time, at === hits[0] ? beat * 1.2 : beat * 0.6, 0.05);
      const low = at % 2 === 0 ? bass[at / 2] : null;
      if (low) {
        voice("triangle", low, time, 0.008, beat * 0.95, 0.26);
        voice("sine", low * 2, time, 0.005, beat * 0.4, 0.06);
      }
      if (at % 2 === 0) brush(time, 0.004, 0.09, 0.05);
      if (at === 3 || at === 7) brush(time, 0.004, 0.06, 0.035);
      if (at === 2 || at === 6) brush(time, 0.03, 0.2, 0.07);
    },
  };
}
