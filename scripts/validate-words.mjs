import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../src/data/weeks/', import.meta.url));
const art = fileURLToPath(new URL('../public/art/', import.meta.url));
const errors = [];
const seen = { id: new Map(), en: new Map(), he: new Map(), emoji: new Map() };
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

files.forEach((file, i) => {
  const expected = `week-${String(i + 1).padStart(2, '0')}.json`;
  if (file !== expected) errors.push(`${file}: expected ${expected} (no gaps)`);
  const words = JSON.parse(readFileSync(dir + file, 'utf8'));
  if (i === 0 && (words.length < 10 || words.length > 15)) errors.push(`${file}: week 1 needs 10-15 words`);
  if (i > 0 && words.length !== 5) errors.push(`${file}: needs exactly 5 words, has ${words.length}`);
  for (const w of words) {
    for (const key of ['id', 'en', 'he', 'emoji', 'category']) if (!w[key]) errors.push(`${file}: missing ${key} in ${JSON.stringify(w)}`);
    if (!existsSync(`${art}${w.id}.png`)) errors.push(`${file}: "${w.en}" has no picture public/art/${w.id}.png (npm run art)`);
    if (!/^[a-z]+( [a-z]+)?$/.test(w.en ?? '')) errors.push(`${file}: "${w.en}" must be lowercase English letters`);
    if (!/[\u0590-\u05FF]/.test(w.he ?? '')) errors.push(`${file}: "${w.en}" has no Hebrew translation`);
    for (const key of Object.keys(seen)) {
      const prev = seen[key].get(w[key]);
      if (prev) errors.push(`${file}: duplicate ${key} "${w[key]}" (also in ${prev})`);
      seen[key].set(w[key], file);
    }
  }
});

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`OK: ${files.length} week file(s), ${seen.id.size} words`);
