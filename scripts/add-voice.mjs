// Cuts one recording into lines and adds them to src/data/voice.json. Needs ffmpeg.
// npm run voice -- recording.wav "כלב" "חתול" ...   (in the order they are spoken, with a pause between them)
// npm run voice -- recording.wav dog cat ...         (English: record "The word is: dog." for each, so that it is said clearly. Only the word is kept.)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [file, ...texts] = process.argv.slice(2);
const RATE = 24000;
const ffmpeg = (args, input) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
  return r.stdout;
};
const raw = ffmpeg(['-i', file, '-f', 's16le', '-ac', '1', '-ar', `${RATE}`, '-']);
const intro = texts.every((t) => /^[a-z ]+$/i.test(t));
const pieces = texts.length * (intro ? 2 : 1);
const audio = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));

// Stretches of sound, split at the longest pauses.
const FRAME = RATE / 100;
const loud = [];
for (let i = 0; i + FRAME <= audio.length; i += FRAME) if (audio.subarray(i, i + FRAME).some((v) => Math.abs(v) > 400)) loud.push(i / FRAME);
const pauses = loud.slice(1).map((f, i) => ({ from: loud[i], to: f, len: f - loud[i] })).sort((a, b) => b.len - a.len);
const cuts = pauses.slice(0, pieces - 1).sort((a, b) => a.from - b.from);
if (cuts.length !== pieces - 1 || cuts.some((c) => c.len < 20)) throw new Error('The pauses do not match the number of texts. Record fewer texts at once.');

/** A hard פּ or כּ closes the mouth, so there is silence inside the word; a soft פ or כ hisses through. A transcription does not notice the difference. */
function stops(clip) {
  const level = [];
  for (let i = 0; i + FRAME <= clip.length; i += FRAME) level.push(Math.sqrt(clip.subarray(i, i + FRAME).reduce((sum, v) => sum + v * v, 0) / FRAME));
  const from = level.findIndex((v) => v > 0.018);
  const inside = level.slice(from, level.findLastIndex((v) => v > 0.018));
  return inside.some((v, i) => i && v < 0.004 && inside[i - 1] < 0.004);
}

const path = fileURLToPath(new URL('../src/data/voice.json', import.meta.url));
const voice = JSON.parse(readFileSync(path, 'utf8'));
texts.forEach((text, n) => {
  const i = intro ? n * 2 + 1 : n;
  const start = Math.max(0, (i ? cuts[i - 1].to : loud[0]) - 8) * FRAME;
  const end = Math.min(audio.length, ((i < cuts.length ? cuts[i].from : loud.at(-1)) + 12) * FRAME);
  const clip = Float32Array.from(audio.subarray(start, end), (v) => v / 32768);
  const voiced = clip.filter((v) => Math.abs(v) > 0.02);
  const rms = Math.sqrt(voiced.reduce((sum, v) => sum + v * v, 0) / voiced.length);
  const gain = Math.min(0.16 / rms, 0.95 / clip.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  const pcm = Int16Array.from(clip, (v) => v * gain * 32767);
  const mp3 = ffmpeg(['-f', 's16le', '-ar', `${RATE}`, '-ac', '1', '-i', '-', '-b:a', '48k', '-map_metadata', '-1', '-f', 'mp3', '-'], Buffer.from(pcm.buffer));
  // One recording per text, also when it is written with different niqqud.
  const same = (a) => a.replace(/[^a-z\u05d0-\u05ea]/gi, '');
  for (const old of Object.keys(voice)) if (same(old) === same(text)) delete voice[old];
  voice[text] = mp3.toString('base64');
  console.log(`${text}  ${(clip.length / RATE).toFixed(2)} s${/^[\u05d0-\u05ea][^ ]*[פכ]/.test(text) ? `  ${stops(clip) ? 'HARD p/k inside' : 'soft f/kh inside'}` : ''}`);
});
writeFileSync(path, JSON.stringify(voice, null, 0).replaceAll('","', '",\n"'));
