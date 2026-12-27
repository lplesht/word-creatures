import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A stand-in for the browser's AudioContext, enough to see when the game makes a new one. */
class FakeContext {
  static made: FakeContext[] = [];
  /** Notes stopped at once, not at their planned end. */
  static silenced = 0;
  state = 'suspended';
  currentTime = 0;
  /** Whether resume() really starts it, as on a healthy phone. */
  static resumes = true;
  closed = false;
  onstatechange: (() => void) | null = null;
  constructor() {
    FakeContext.made.push(this);
  }
  resume() {
    if (FakeContext.resumes) this.state = 'running';
    return Promise.resolve();
  }
  close() {
    this.closed = true;
    this.state = 'closed';
    return Promise.resolve();
  }
  setState(s: string) {
    this.state = s;
    this.onstatechange?.();
  }
  private node() {
    const n = { connect: (to: unknown) => to, disconnect() {}, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} } };
    return n;
  }
  createGain() {
    return this.node();
  }
  createDynamicsCompressor() {
    return { ...this.node(), threshold: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 } };
  }
  get destination() {
    return {};
  }
  createOscillator() {
    return { ...this.node(), type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop: (at?: number) => void (at === undefined && FakeContext.silenced++) };
  }
}

async function load() {
  vi.resetModules();
  return import('../src/fx/sfx');
}

describe('sound that heals itself on iPhone', () => {
  beforeEach(() => {
    FakeContext.made = [];
    FakeContext.resumes = true;
    vi.stubGlobal('AudioContext', FakeContext);
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('makes one context and keeps it while it works', async () => {
    const { unlockSfx } = await load();
    unlockSfx();
    FakeContext.made[0].currentTime = 1;
    vi.advanceTimersByTime(2000);
    FakeContext.made[0].currentTime = 3;
    unlockSfx();
    expect(FakeContext.made).toHaveLength(1);
  });

  it('replaces a context that resume() cannot start, at the next tap', async () => {
    const { unlockSfx, RESUME_WAIT } = await load();
    FakeContext.resumes = false;
    unlockSfx();
    vi.advanceTimersByTime(RESUME_WAIT + 10);
    FakeContext.resumes = true;
    unlockSfx();
    expect(FakeContext.made).toHaveLength(2);
    expect(FakeContext.made[0].closed).toBe(true);
    expect(FakeContext.made[1].state).toBe('running');
  });

  it('stops the party music when the party ends, and plays none before the first tap', async () => {
    const { unlockSfx, partyMusic } = await load();
    FakeContext.silenced = 0;
    partyMusic()();
    vi.advanceTimersByTime(1000);
    expect(FakeContext.silenced).toBe(0);
    unlockSfx();
    const stop = partyMusic();
    expect(FakeContext.silenced).toBe(0);
    stop();
    vi.advanceTimersByTime(1000);
    expect(FakeContext.silenced).toBeGreaterThan(100);
  });

  it('replaces an interrupted context', async () => {
    const { unlockSfx } = await load();
    unlockSfx();
    FakeContext.made[0].setState('interrupted');
    unlockSfx();
    expect(FakeContext.made).toHaveLength(2);
  });

  it('replaces a "running" context whose clock stopped', async () => {
    const { unlockSfx } = await load();
    unlockSfx();
    unlockSfx(); // the first tap that finds it running notes its clock
    vi.advanceTimersByTime(3000);
    unlockSfx();
    expect(FakeContext.made).toHaveLength(2);
  });

  it('the sound button always builds a new context and hands it to the recorded voice', async () => {
    const { unlockSfx, restoreSound, voiceOut } = await load();
    unlockSfx();
    restoreSound();
    expect(FakeContext.made).toHaveLength(2);
    expect(voiceOut()?.ctx).toBe(FakeContext.made[1]);
  });
});
