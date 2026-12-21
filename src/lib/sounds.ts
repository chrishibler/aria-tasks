// Synthesized sounds using the Web Audio API — no audio assets.

let audioCtx: AudioContext | null = null;
const stateListeners = new Set<() => void>();

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;

    // iOS puts Web Audio in the "ambient" audio session, which the physical
    // ringer switch silences — unlike <audio> elements. Safari's AudioSession
    // API lets us opt into "playback", which ignores the switch. Set before
    // constructing the context; harmlessly absent on other browsers.
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) {
      try {
        nav.audioSession.type = "playback";
      } catch {
        // Not fatal — we just stay subject to the ringer switch.
      }
    }

    audioCtx = new Ctor();
    audioCtx.addEventListener("statechange", () => stateListeners.forEach((l) => l()));
  }
  return audioCtx;
}

function playNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  gain = 0.18,
  type: OscillatorType = "triangle"
) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  // Quick attack, smooth exponential decay.
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.exponentialRampToValueAtTime(gain, startTime + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(env);
  env.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

// The celebration: a cheerful ascending arpeggio with a little sparkle on top.
function scheduleArpeggio(ctx: AudioContext) {
  // Small lead-in: scheduling exactly at currentTime can clip the attack.
  const now = ctx.currentTime + 0.02;
  // Major arpeggio: C5, E5, G5, C6 — bright and happy.
  const arpeggio = [523.25, 659.25, 783.99, 1046.5];
  arpeggio.forEach((freq, i) => {
    playNote(ctx, freq, now + i * 0.08, 0.35, 0.16, "triangle");
  });

  // A high sparkle to top it off.
  playNote(ctx, 1567.98, now + arpeggio.length * 0.08 + 0.02, 0.5, 0.09, "sine");
}

export function playSuccessSound() {
  const ctx = getCtx();
  if (!ctx) return;

  // A suspended context's currentTime doesn't advance, so scheduling before
  // resume() settles puts every note in the past and nothing is heard. resume()
  // still has to be called from the gesture — it is, since this runs from the
  // click handler — but the notes must wait for it.
  // Not just "suspended": iOS also reports "interrupted" after a sleep or call.
  if (ctx.state !== "running") {
    ctx.resume().then(() => scheduleArpeggio(ctx)).catch(() => {});
    return;
  }

  scheduleArpeggio(ctx);
}

// --- Alarms ---

export function subscribeAudio(listener: () => void) {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

/** Whether a sound played right now would be heard. */
export function isAudioReady(): boolean {
  return audioCtx?.state === "running";
}

/** Browsers only allow this from a tap or key press; elsewhere it's a no-op. */
export function unlockAudio() {
  const ctx = getCtx();
  if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
}

// Compresses the mix so it can be pushed close to full volume without the
// overlapping notes clipping.
function createLoudOutput(ctx: BaseAudioContext): AudioNode {
  const input = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.ratio.value = 12;
  compressor.attack.value = 0.003;
  input.connect(compressor).connect(ctx.destination);
  return input;
}

// Unlike playNote this holds its volume until the end, which reads as louder.
function playHeldNote(
  ctx: BaseAudioContext,
  output: AudioNode,
  { from, to = from, start, duration, type, gain }: {
    from: number;
    to?: number;
    start: number;
    duration: number;
    type: OscillatorType;
    gain: number;
  }
) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.linearRampToValueAtTime(to, start + duration);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + 0.01);
  env.gain.setValueAtTime(gain, start + duration - 0.05);
  env.gain.linearRampToValueAtTime(0, start + duration);
  osc.connect(env).connect(output);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Three quick rising alarm-clock bursts: get ready. */
export function scheduleWarning(ctx: BaseAudioContext, at: number) {
  const output = createLoudOutput(ctx);
  for (let burst = 0; burst < 3; burst++) {
    [880, 1108.73, 1318.51].forEach((freq, i) => {
      const start = at + burst * 0.6 + i * 0.13;
      playHeldNote(ctx, output, { from: freq, start, duration: 0.12, type: "square", gain: 0.5 });
      playHeldNote(ctx, output, { from: freq * 2, start, duration: 0.12, type: "triangle", gain: 0.4 });
    });
  }
}

/** Sad trombone: three falling notes and a long droop. */
export function scheduleFail(ctx: BaseAudioContext, at: number) {
  const output = createLoudOutput(ctx);
  const notes = [
    { from: 311.13, to: 300, start: 0, duration: 0.35 },
    { from: 293.66, to: 283, start: 0.4, duration: 0.35 },
    { from: 277.18, to: 267, start: 0.8, duration: 0.35 },
    { from: 261.63, to: 185, start: 1.2, duration: 1.1 },
  ];
  notes.forEach(({ from, to, start, duration }) => {
    playHeldNote(ctx, output, { from, to, start: at + start, duration, type: "sawtooth", gain: 0.6 });
    // An octave up, as tablet speakers barely reproduce the low notes.
    playHeldNote(ctx, output, { from: from * 2, to: to * 2, start: at + start, duration, type: "square", gain: 0.35 });
  });
}

function playAlarm(schedule: (ctx: BaseAudioContext, at: number) => void, delay: number) {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === "running") {
    schedule(ctx, ctx.currentTime + 0.02 + delay);
    return;
  }
  // Without a tap, resume() stays pending until the next one. By then the alarm
  // is old news, so drop it rather than blare at whoever touched the screen.
  const asked = Date.now();
  ctx
    .resume()
    .then(() => {
      if (Date.now() - asked < 2000) schedule(ctx, ctx.currentTime + 0.02 + delay);
    })
    .catch(() => {});
}

/** Loud "starting soon" alarm. `delay` is in seconds. */
export function playWarningSound(delay = 0) {
  playAlarm(scheduleWarning, delay);
}

/** Loud "out of time" sound. */
export function playFailSound(delay = 0) {
  playAlarm(scheduleFail, delay);
}
