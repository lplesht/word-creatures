import { voiceOut } from '../fx/sfx';

/**
 * Hebrew is played from recordings (src/data/voice.json: text with niqqud -> mp3), so it sounds the same on every phone.
 * English, and Hebrew that has no recording yet, is read by the phone.
 */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const PREFERRED: Record<string, string[]> = { 'en-US': ['Samantha', 'Ava'], 'he-IL': ['Carmit'] };

function voiceFor(lang: string) {
  const voices = synth?.getVoices().filter((v) => v.lang.replace('_', '-') === lang) ?? [];
  return PREFERRED[lang]?.map((n) => voices.find((v) => v.name.startsWith(n))).find(Boolean) ?? voices[0];
}

/** Only the letters count, so the text on the screen finds its recording with or without niqqud and punctuation. */
export const letters = (text: string) => text.replace(/[^\u05d0-\u05ea]/g, '');

const recordings: Promise<Map<string, string>> = import('../data/voice.json')
  .then((m) => new Map(Object.entries(m.default as Record<string, string>).map(([text, mp3]) => [letters(text), mp3])))
  .catch(() => new Map());
const decoded = new Map<string, Promise<AudioBuffer>>();

async function recording(text: string, ctx: AudioContext): Promise<AudioBuffer | undefined> {
  const key = letters(text);
  const mp3 = (await recordings).get(key);
  if (!mp3) return;
  if (!decoded.has(key)) decoded.set(key, ctx.decodeAudioData(Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0)).buffer));
  return decoded.get(key)!.catch(() => undefined);
}

type Part = { en?: string; he?: string };
let unlocked = false;
let waiting: Part[] = [];
let timer = 0;
/** Goes up with every say(), so that older speech knows it was interrupted. */
let turn = 0;
let playing: AudioBufferSourceNode | undefined;

function utter(text: string, lang: 'en-US' | 'he-IL') {
  return new Promise<void>((done) => {
    if (!synth) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const voice = voiceFor(lang);
    if (voice) u.voice = voice;
    u.rate = lang === 'en-US' ? 0.8 : 0.95;
    u.onend = u.onerror = () => done();
    // Some phones forget to report the end.
    setTimeout(done, 1800 + text.length * 130);
    synth.speak(u);
  });
}

function play(buffer: AudioBuffer, { ctx, out }: { ctx: AudioContext; out: AudioNode }) {
  return new Promise<void>((done) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.onended = () => done();
    setTimeout(done, buffer.duration * 1000 + 400);
    playing = source;
    source.start();
  });
}

async function speak(parts: Part[], mine: number) {
  for (const p of parts) {
    if (p.en) await utter(p.en, 'en-US');
    else if (p.he) {
      const audio = voiceOut();
      const buffer = audio && (await recording(p.he, audio.ctx));
      if (mine !== turn) return;
      await (buffer ? play(buffer, audio!) : utter(p.he, 'he-IL'));
    }
    if (mine !== turn) return;
  }
}

/** Speaks after a short sound effect, so that they do not cover each other. */
export function sayAfter(ms: number, ...parts: Part[]) {
  clearTimeout(timer);
  timer = window.setTimeout(() => say(...parts), ms);
}

export function say(...parts: Part[]) {
  clearTimeout(timer);
  // Before the first tap iOS would drop this. It is spoken at that tap, unless the tap itself says something.
  if (!unlocked) return void (waiting = parts);
  turn++;
  synth?.cancel();
  playing?.stop();
  playing = undefined;
  void speak(parts, turn);
}

export function unlockSpeech() {
  if (unlocked) return;
  unlocked = true;
  void utter(' ', 'en-US');
  if (waiting.length) sayAfter(150, ...waiting);
}
