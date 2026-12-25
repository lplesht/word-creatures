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

function note(freq: number, at = 0, len = 0.18, { type = 'triangle' as OscillatorType, vol = 0.16, to = freq } = {}) {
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
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + len + 0.02);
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
