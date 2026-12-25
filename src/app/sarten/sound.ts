import { createLounge, LOUNGE_STEPS, swingSeconds } from "./lounge";
import { frequency } from "./notes";

/** Tonada original en do mayor, a dos voces. "-" es silencio. */
const LEAD =
  "C5 - E5 G5 - E5 C5 - D5 - F5 A5 - F5 D5 - E5 - G5 C6 - G5 E5 - D5 E5 D5 B4 G4 - - - " +
  "C5 - E5 G5 - E5 C5 - F5 - A5 C6 - A5 F5 - G5 - E5 C5 D5 - B4 - C5 - G4 - C5 - - -";
const BASS = "C3 G3 C3 G3 D3 A3 D3 A3 C3 G3 C3 G3 G2 D3 G2 B2 C3 G3 C3 G3 F2 C3 F2 C3 G2 D3 G2 D3 C3 G2 C3 -";

export const lead = LEAD.split(" ");
export const bass = BASS.split(" ");

const STEP_SECONDS = 60 / 138 / 2;
const LOOKAHEAD = 0.15;

/** Fritura: siseo de aceite que sube y baja, con chasquidos sueltos. Suena en bucle. */
export function fryingBuffer(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let value = 0;
  let pop = 0;
  for (let i = 0; i < data.length; i++) {
    // Cada valor se mantiene dos muestras: ruido áspero, de consola antigua.
    if (i % 2 === 0) value = Math.random() * 2 - 1;
    if (Math.random() < 28 / ctx.sampleRate) pop = 0.5 + Math.random() * 0.5;
    pop *= 1 - 260 / ctx.sampleRate;
    // Vueltas enteras en los 3 segundos, para que el bucle no se note.
    const phase = (i / data.length) * Math.PI * 2;
    const swell = 0.3 + 0.06 * Math.sin(phase * 4) + 0.05 * Math.sin(phase * 11);
    data[i] = value * Math.min(1, swell + pop);
  }
  return buffer;
}

export type Sound = ReturnType<typeof createSound>;

export function createSound() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.connect(ctx.destination);

  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = i % 3 ? data[i - 1] : Math.random() * 2 - 1;

  let music: GainNode | null = null;
  /** Pulso al que tiende el jazz del modo infinito. */
  let tempo = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const sizzle = ctx.createGain();
  sizzle.gain.value = 0;
  sizzle.connect(master);
  const pan = ctx.createBufferSource();
  pan.buffer = fryingBuffer(ctx);
  pan.loop = true;
  // Sin graves suena a aceite y no a viento.
  const crisp = ctx.createBiquadFilter();
  crisp.type = "highpass";
  crisp.frequency.value = 1500;
  pan.connect(crisp);
  crisp.connect(sizzle);
  pan.start();

  function envelope(out: AudioNode, time: number, length: number, volume: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(out);
    return gain;
  }

  function tone(out: AudioNode, type: OscillatorType, from: number, to: number, time: number, length: number, volume: number) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + length);
    osc.connect(envelope(out, time, length, volume));
    osc.start(time);
    osc.stop(time + length);
  }

  function noise(out: AudioNode, time: number, length: number, volume: number) {
    const source = ctx.createBufferSource();
    source.buffer = hiss;
    source.connect(envelope(out, time, length, volume));
    source.start(time);
    source.stop(time + length);
  }

  function melody(notes: string[], gap: number, length: number) {
    notes.forEach((note, i) => {
      const hz = frequency(note);
      tone(master, "square", hz, hz, ctx.currentTime + i * gap, length, 0.12);
    });
  }

  function stopMusic() {
    clearInterval(timer);
    music?.disconnect();
    music = null;
  }

  function playStep(out: AudioNode, step: number, time: number) {
    const high = lead[step];
    if (high !== "-") tone(out, "square", frequency(high), frequency(high), time, 0.17, 0.07);
    if (step % 2 === 0) {
      const low = bass[step / 2];
      if (low !== "-") tone(out, "triangle", frequency(low), frequency(low), time, 0.22, 0.3);
    }
    noise(out, time, step % 4 === 2 ? 0.08 : 0.02, step % 4 === 2 ? 0.08 : 0.04);
  }

  return {
    /** Los navegadores solo permiten sonar tras un gesto; llamar en cada toque. */
    unlock() {
      if (ctx.state !== "running" && ctx.state !== "closed") void ctx.resume().catch(() => {});
    },
    setMuted(muted: boolean) {
      master.gain.value = muted ? 0 : 0.9;
    },
    /** Sin pulso suena la tonada de los niveles; con pulso, el jazz del modo infinito. */
    startMusic(bpm?: number) {
      stopMusic();
      const out = ctx.createGain();
      out.connect(master);
      music = out;
      const lounge = bpm ? createLounge(ctx, out) : null;
      tempo = bpm ?? 0;
      let current = tempo;
      let step = 0;
      let next = ctx.currentTime + 0.05;
      const schedule = () => {
        // Si el temporizador se retrasó, sigue desde ahora en vez de amontonar notas.
        if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
        while (next < ctx.currentTime + LOOKAHEAD) {
          if (lounge) {
            // Se acerca al pulso nuevo poco a poco, sin saltos.
            current += (tempo - current) * 0.12;
            lounge.play(step, next, current);
            next += swingSeconds(step, current);
            step = (step + 1) % LOUNGE_STEPS;
          } else {
            playStep(out, step, next);
            step = (step + 1) % lead.length;
            next += STEP_SECONDS;
          }
        }
      };
      schedule();
      timer = setInterval(schedule, 40);
    },
    setTempo(bpm: number) {
      tempo = bpm;
    },
    stopMusic,
    /** Volumen de la fritura, de 0 a 1. */
    sizzle(level: number) {
      sizzle.gain.setTargetAtTime(level * 0.3, ctx.currentTime, 0.06);
    },
    /** Cáscara que se rompe y huevo que cae en el aceite. */
    crack() {
      const now = ctx.currentTime;
      noise(master, now, 0.03, 0.3);
      noise(master, now + 0.05, 0.04, 0.35);
      tone(master, "square", 900, 300, now, 0.05, 0.08);
      noise(master, now + 0.1, 0.6, 0.16);
    },
    /** Cuchara raspando la sartén. */
    stir() {
      for (let i = 0; i < 4; i++) noise(master, ctx.currentTime + i * 0.18, 0.12, 0.14);
    },
    /** Suena cuando el huevo llega al plato. */
    coin(delay: number) {
      const at = ctx.currentTime + delay;
      tone(master, "square", 988, 988, at, 0.07, 0.09);
      tone(master, "square", 1319, 1319, at + 0.07, 0.22, 0.09);
    },
    /** Salero que se agita. */
    shake() {
      for (let i = 0; i < 7; i++) noise(master, ctx.currentTime + i * 0.17, 0.09, i % 2 ? 0.12 : 0.2);
    },
    /** Caja registradora. */
    buy() {
      melody(["G5", "C6", "E6"], 0.07, 0.18);
      noise(master, ctx.currentTime, 0.06, 0.2);
    },
    win() {
      melody(["C5", "E5", "G5", "C6", "G5", "C6"], 0.1, 0.2);
    },
    good() {
      tone(master, "square", 260, 780, ctx.currentTime, 0.16, 0.12);
    },
    perfect() {
      melody(["E5", "G5", "C6"], 0.06, 0.14);
    },
    fail(endless: boolean) {
      tone(master, "square", 220, 60, ctx.currentTime, 0.35, 0.18);
      noise(master, ctx.currentTime, 0.3, 0.2);
      if (endless) {
        // El chef golpea el timbre de servicio.
        for (const delay of [0.28, 0.42]) {
          tone(master, "sine", 2093, 2093, ctx.currentTime + delay, 0.35, 0.12);
          tone(master, "sine", 5588, 5588, ctx.currentTime + delay, 0.12, 0.04);
        }
        return;
      }
      // Doña Clueca protesta: co, co, cooo.
      [[620, 420, 0.07], [620, 420, 0.07], [560, 900, 0.2]].forEach(([from, to, length], i) => {
        tone(master, "square", from, to, ctx.currentTime + 0.3 + i * 0.12, length, 0.1);
      });
    },
    over(endless: boolean) {
      stopMusic();
      if (endless) {
        const { piano } = createLounge(ctx, master);
        ["C5", "A4", "F4", "D4"].forEach((note, i) => piano(frequency(note), ctx.currentTime + i * 0.2, 0.9, 0.2));
        for (const note of ["Bb2", "Db3", "F3", "G3"]) piano(frequency(note), ctx.currentTime + 0.8, 2, 0.12);
        return;
      }
      melody(["G4", "E4", "D4", "C4"], 0.17, 0.25);
    },
    pause() {
      if (ctx.state === "running") void ctx.suspend().catch(() => {});
    },
    close() {
      stopMusic();
      void ctx.close().catch(() => {});
    },
  };
}
