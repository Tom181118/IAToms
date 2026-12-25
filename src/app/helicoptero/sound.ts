import { BPM, frequency, notesAt, TOTAL_STEPS } from "./song";

const STEP_SECONDS = 60 / BPM / 4;
const LOOKAHEAD = 0.15;

/** Onda de pulso, el timbre típico de las consolas de 8 bits. */
function pulseWave(ctx: BaseAudioContext, duty: number) {
  const real = new Float32Array(32);
  for (let n = 1; n < real.length; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  return ctx.createPeriodicWave(real, new Float32Array(32));
}

/** Ruido áspero: cada valor se mantiene varias muestras. */
function noiseBuffer(ctx: BaseAudioContext, hold: number) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let value = 0;
  for (let i = 0; i < data.length; i++) {
    if (i % hold === 0) value = Math.random() * 2 - 1;
    data[i] = value;
  }
  return buffer;
}

export function createSynth(ctx: BaseAudioContext) {
  const pulses = { thin: pulseWave(ctx, 0.25), buzzy: pulseWave(ctx, 0.125) };
  const hiss = noiseBuffer(ctx, 2);
  const crunch = noiseBuffer(ctx, 14);

  function envelope(out: AudioNode, time: number, length: number, volume: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(out);
    return gain;
  }

  function tone(out: AudioNode, wave: "thin" | "buzzy" | "triangle" | "square", from: number, to: number, time: number, length: number, volume: number) {
    const osc = ctx.createOscillator();
    if (wave === "triangle" || wave === "square") osc.type = wave;
    else osc.setPeriodicWave(pulses[wave]);
    osc.frequency.setValueAtTime(from, time);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, time + length);
    osc.connect(envelope(out, time, length, volume));
    osc.start(time);
    osc.stop(time + length);
  }

  function noise(out: AudioNode, buffer: AudioBuffer, time: number, length: number, volume: number) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(envelope(out, time, length, volume));
    source.start(time);
    source.stop(time + length);
  }

  return {
    playStep(out: AudioNode, step: number, time: number) {
      const notes = notesAt(step);
      if (notes.lead) tone(out, "thin", notes.lead, notes.lead, time, 0.3, 0.26);
      tone(out, "buzzy", notes.arpeggio, notes.arpeggio, time, 0.08, 0.12);
      if (notes.bass) tone(out, "triangle", notes.bass, notes.bass, time, 0.13, 0.42);
      if (notes.kick) tone(out, "triangle", 170, 45, time, 0.1, 0.5);
      if (notes.snare) noise(out, hiss, time, 0.12, 0.24);
      if (notes.hat) noise(out, hiss, time, 0.03, 0.07);
    },
    playUpgrade(out: AudioNode, time: number) {
      ["E5", "G5", "B5", "E6"].forEach((note, i) => {
        const hz = frequency(note);
        tone(out, "square", hz, hz, time + i * 0.06, 0.14, 0.12);
      });
    },
    playCoin(out: AudioNode, time: number) {
      tone(out, "square", frequency("A5"), frequency("A5"), time, 0.06, 0.1);
      tone(out, "square", frequency("D6"), frequency("D6"), time + 0.06, 0.2, 0.1);
    },
    playExplosion(out: AudioNode, time: number) {
      noise(out, crunch, time, 1.1, 0.6);
      noise(out, hiss, time, 0.25, 0.35);
      tone(out, "square", 220, 30, time, 0.5, 0.25);
      for (const delay of [0.12, 0.2, 0.32, 0.42]) tone(out, "square", 140, 35, time + delay, 0.18, 0.12);
    },
  };
}

export type Sound = ReturnType<typeof createSound>;

export function createSound() {
  const ctx = new AudioContext();
  const synth = createSynth(ctx);
  const master = ctx.createGain();
  master.connect(ctx.destination);

  let music: GainNode | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;

  function stopMusic() {
    clearInterval(timer);
    music?.disconnect();
    music = null;
  }

  return {
    /** Los navegadores solo permiten sonar tras un gesto; llamar en cada toque. */
    unlock() {
      if (ctx.state !== "running" && ctx.state !== "closed") void ctx.resume().catch(() => {});
    },
    setMuted(muted: boolean) {
      master.gain.value = muted ? 0 : 0.9;
    },
    startMusic() {
      stopMusic();
      const out = ctx.createGain();
      out.connect(master);
      music = out;
      let step = 0;
      let next = ctx.currentTime + 0.05;
      const schedule = () => {
        // Si el temporizador se retrasó, sigue desde ahora en vez de amontonar notas.
        if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
        while (next < ctx.currentTime + LOOKAHEAD) {
          synth.playStep(out, step, next);
          step = (step + 1) % TOTAL_STEPS;
          next += STEP_SECONDS;
        }
      };
      schedule();
      timer = setInterval(schedule, 40);
    },
    upgrade() {
      synth.playUpgrade(master, ctx.currentTime);
    },
    coin() {
      synth.playCoin(master, ctx.currentTime);
    },
    explode() {
      stopMusic();
      synth.playExplosion(master, ctx.currentTime);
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
