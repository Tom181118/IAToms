import { frequency, notesAt, type Song, totalSteps } from "./song";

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
    playStep(out: AudioNode, song: Song, step: number, time: number) {
      const notes = notesAt(song, step);
      if (notes.lead && song.lead === "pulse") tone(out, "thin", notes.lead, notes.lead, time, 0.3, 0.26);
      if (notes.lead && song.lead === "flute") {
        tone(out, "triangle", notes.lead * 0.97, notes.lead, time, 0.34, 0.24);
        // El soplido.
        noise(out, hiss, time, 0.05, 0.03);
      }
      if (song.arpeggio === "buzzy") tone(out, "buzzy", notes.arpeggio, notes.arpeggio, time, 0.08, 0.12);
      else {
        tone(out, "triangle", notes.arpeggio, notes.arpeggio, time, 0.14, 0.1);
        // El golpe de la baqueta en la madera: dos octavas más arriba y muy corto.
        tone(out, "triangle", notes.arpeggio * 4, notes.arpeggio * 4, time, 0.03, 0.06);
      }
      if (notes.tom) {
        const { hz, soft } = notes.tom;
        tone(out, "triangle", hz * 1.7, hz, time, soft ? 0.1 : 0.22, soft ? 0.19 : 0.42);
        // El golpe de la mano en el cuero.
        if (!soft) noise(out, crunch, time, 0.03, 0.12);
      }
      if (notes.bird) for (const delay of [0, 0.09, 0.18]) tone(out, "square", 1900, 2700, time + delay, 0.07, 0.035);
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
    startMusic(song: Song) {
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
          synth.playStep(out, song, step, next);
          step = (step + 1) % totalSteps(song);
          next += 60 / song.bpm / 4;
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
