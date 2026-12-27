/** Short game sounds, synthesised so that there is nothing to download. */
let ctx: AudioContext | undefined;
/** All sounds go through a limiter, so they are loud on a phone speaker but never crackle. */
let out: AudioNode;
let voice: AudioNode;
/**
 * iPhones can leave a context stuck: suspended or interrupted for good, or "running" with its clock stopped,
 * and then only a new context plays again. A stuck one is replaced at the next tap, since iOS starts sound only inside a tap.
 */
let stuck = false;
/** The context's clock and the wall clock at the last tap, to see whether the clock still moves. */
let lastTap: { audio: number; wall: number } | undefined;
/** How long resume() may take before the context counts as stuck. */
export const RESUME_WAIT = 600;

type SessionNav = { audioSession?: { type: string } };

function build() {
  // Newer iOS: play even when the ring switch is on silent, as speech does.
  // Setting it again after a stuck context wakes the page's audio session too.
  const session = (navigator as SessionNav).audioSession;
  if (session) {
    session.type = 'auto';
    session.type = 'playback';
  }
  const fresh = new AudioContext();
  const gain = fresh.createGain();
  gain.gain.value = 2.2;
  const limiter = fresh.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  gain.connect(limiter).connect(fresh.destination);
  fresh.onstatechange = () => {
    const state = fresh.state as string;
    if (fresh === ctx && (state === 'interrupted' || state === 'closed')) stuck = true;
  };
  ctx = fresh;
  out = gain;
  // The recorded voice is already loud, so it skips the boost.
  voice = limiter;
  stuck = false;
  lastTap = undefined;
}

function rebuild() {
  const old = ctx;
  ctx = undefined;
  if (old && old.state !== 'closed') old.close().catch(() => {});
  build();
}

/** Resumes, and if the context is still not playing a moment later, has the next tap replace it. */
function wake(c: AudioContext) {
  if (c.state === 'running') return;
  c.resume().catch(() => {});
  setTimeout(() => {
    if (c === ctx && c.state !== 'running') stuck = true;
  }, RESUME_WAIT);
}

/** Must first run inside a tap, or iOS keeps the sound off. */
export function unlockSfx() {
  const state = ctx?.state as string | undefined;
  if (!ctx || stuck || state === 'interrupted' || state === 'closed') rebuild();
  let c = ctx!;
  if (c.state === 'running') {
    const now = { audio: c.currentTime, wall: Date.now() };
    // Running, but the clock has not moved since the last tap: nothing would be heard.
    if (lastTap && now.wall - lastTap.wall > 1000 && now.audio === lastTap.audio) {
      rebuild();
      c = ctx!;
    } else lastTap = now;
  }
  wake(c);
}

/** For the sound button: always builds a new context and plays a short tune once it runs. Call it inside a tap. */
export function restoreSound() {
  rebuild();
  const c = ctx!;
  const ring = () => {
    if (c === ctx && c.state === 'running') sfx.win();
  };
  if (c.state === 'running') return ring();
  c.resume().then(ring, () => {});
  wake(c);
}

/** Where recorded speech is played. Nothing before the first tap. */
export function voiceOut() {
  if (!ctx) return;
  wake(ctx);
  return { ctx, out: voice };
}

// Coming back to the game after the phone was locked or another app played: check the sound again.
if (typeof document !== 'undefined') {
  const back = () => {
    if (document.visibilityState !== 'visible' || !ctx) return;
    lastTap = undefined;
    wake(ctx);
  };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', (e) => {
    // A page restored from the back-forward cache keeps a context that often never plays again.
    if (e.persisted && ctx) stuck = true;
    back();
  });
}

function note(freq: number, at = 0, len = 0.18, { type = 'triangle' as OscillatorType, vol = 0.16, to = freq, into = out } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + len);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(gain).connect(into);
  osc.start(t);
  osc.stop(t + len + 0.02);
  return osc;
}

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const run = (notes: number[], step: number, len = 0.22, vol = 0.16) => notes.forEach((f, i) => note(f, i * step, len, { vol }));

export const sfx = {
  tap: () => note(620, 0, 0.07, { to: 920, vol: 0.2 }),
  /** Climbs a step with every answer in a row. */
  good: (streak: number) => {
    const i = Math.min(streak, 5);
    run([SCALE[i], SCALE[i + 1], SCALE[i + 2]], 0.075);
  },
  oops: () => note(740, 0, 0.26, { to: 520, vol: 0.15 }),
  star: () => run([1319, 1760], 0.06, 0.16, 0.1),
  flip: () => note(640, 0, 0.1, { to: 1150, vol: 0.26 }),
  giggle: () => [0, 1, 2].forEach((i) => note(760 + i * 90, i * 0.09, 0.09, { type: 'sine', to: 1000 + i * 90, vol: 0.13 })),
  munch: () => [0, 1, 2].forEach((i) => note(820, i * 0.13, 0.08, { type: 'square', to: 460, vol: 0.09 })),
  crack: () => [0, 1].forEach((i) => note(1400 - i * 300, i * 0.05, 0.05, { type: 'square', to: 600, vol: 0.1 })),
  hit: () => note(1000, 0, 0.25, { type: 'sawtooth', to: 420, vol: 0.18 }),
  rise: () => note(560, 0, 1.3, { to: 1900, vol: 0.13 }),
  win: () => {
    run([523, 659, 784, 1047], 0.12, 0.3);
    [523, 659, 784, 1047].forEach((f) => note(f, 0.55, 0.8, { vol: 0.08 }));
  },
};

/** The party tune, written for this game: 8 bars of 8 steps, as semitones above middle C (null is a rest). */
const TUNE: (number | null)[][] = [
  [16, 19, null, 16, 12, null, 14, 16],
  [17, 21, null, 17, 12, null, 17, null],
  [19, 23, null, 21, 19, null, 17, 14],
  [16, 19, 24, null, 19, null, null, null],
  [21, null, 21, 24, 23, 21, null, 16],
  [17, null, 21, 24, null, 21, 17, null],
  [19, 21, 23, 26, null, 23, 19, null],
  [24, null, 19, 16, 12, null, null, null],
];
const CHORDS = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
const STEP = 60 / 138 / 2;
const pitch = (semitones: number) => 261.63 * 2 ** (semitones / 12);

/** Plays the party tune twice (about half a minute), under the voice. Returns what stops it. */
export function partyMusic(): () => void {
  if (!ctx || ctx.state !== 'running') return () => {};
  const c = ctx;
  const bus = c.createGain();
  const now = c.currentTime;
  // Softer at first, while the voice speaks.
  bus.gain.setValueAtTime(0.4, now);
  bus.gain.setValueAtTime(0.4, now + 3);
  bus.gain.linearRampToValueAtTime(0.85, now + 4);
  bus.connect(out);
  const playing: (OscillatorNode | undefined)[] = [];
  const add = (...args: Parameters<typeof note>) => playing.push(note(args[0], args[1], args[2], { ...args[3], into: bus }));
  const bars = TUNE.length * 2;
  for (let bar = 0; bar < bars; bar++) {
    const chord = CHORDS[bar % 8];
    for (let step = 0; step < 8; step++) {
      const at = 0.05 + (bar * 8 + step) * STEP;
      const n = TUNE[bar % 8][step];
      if (n !== null) {
        add(pitch(n), at, STEP * 1.5, { vol: 0.1 });
        // The second time a sparkle joins an octave above.
        if (bar >= 8) add(pitch(n + 12), at, STEP, { type: 'sine', vol: 0.04 });
      }
      if (step % 2 === 0) {
        add(160, at, 0.13, { type: 'sine', to: 55, vol: 0.2 });
        add(pitch(chord[step % 4 ? 2 : 0] - 12), at, STEP * 1.6, { vol: 0.09 });
      } else {
        chord.forEach((x) => add(pitch(x), at, STEP * 0.7, { type: 'square', vol: 0.016 }));
        add(6200, at, 0.035, { type: 'square', to: 5200, vol: 0.012 });
      }
    }
  }
  [0, 4, 7, 12, 16].forEach((x) => add(pitch(x), 0.05 + bars * 8 * STEP, 1.4, { vol: 0.07 }));
  return () => {
    const t = c.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0, t, 0.12);
    setTimeout(() => {
      playing.forEach((o) => o?.stop());
      bus.disconnect();
    }, 600);
  };
}
