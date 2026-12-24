// Downloads one Fluent Emoji 3D picture (MIT, see public/art/LICENSE.txt).
// Usage: npm run art -- <file name without .png> "<Fluent Emoji name>"   e.g.  npm run art -- dog "Dog face"
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [id, name] = process.argv.slice(2);
if (!/^[a-z]+([-/][a-z]+)*$/.test(id ?? '') || !name) {
  console.error('Usage: npm run art -- <id> "<Fluent Emoji name>"');
  process.exit(1);
}
const file = `${name.toLowerCase().replace(/[ -]/g, '_')}_3d`;
const base = `https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/${encodeURIComponent(name)}`;
// Emoji with skin tones keep their neutral version in a Default folder.
for (const url of [`${base}/3D/${file}.png`, `${base}/Default/3D/${file}_default.png`]) {
  const res = await fetch(url);
  if (!res.ok) continue;
  writeFileSync(fileURLToPath(new URL(`../public/art/${id}.png`, import.meta.url)), Buffer.from(await res.arrayBuffer()));
  console.log(`Saved public/art/${id}.png`);
  process.exit(0);
}
console.error(`No 3D picture named "${name}". Names: https://github.com/microsoft/fluentui-emoji/tree/main/assets`);
process.exit(1);
