/** iOS speech synthesis. The first call must come from a tap, so buttons call unlockSpeech(). */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const PREFERRED: Record<string, string[]> = { 'en-US': ['Samantha', 'Ava'], 'he-IL': ['Carmit'] };

function voiceFor(lang: string) {
  const voices = synth?.getVoices().filter((v) => v.lang.replace('_', '-') === lang) ?? [];
  return PREFERRED[lang]?.map((n) => voices.find((v) => v.name.startsWith(n))).find(Boolean) ?? voices[0];
}

function utter(text: string, lang: 'en-US' | 'he-IL') {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voice = voiceFor(lang);
  if (voice) u.voice = voice;
  u.rate = lang === 'en-US' ? 0.8 : 0.95;
  synth?.speak(u);
}

export function say(...parts: { en?: string; he?: string }[]) {
  if (!synth) return;
  synth.cancel();
  for (const p of parts) p.en ? utter(p.en, 'en-US') : p.he && utter(p.he, 'he-IL');
}

let unlocked = false;
export function unlockSpeech() {
  if (unlocked || !synth) return;
  unlocked = true;
  utter(' ', 'en-US');
}
