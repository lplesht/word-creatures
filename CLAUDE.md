# Word creatures

Hebrew (RTL) English-learning PWA for young children. Preact + Vite, Firebase, GitHub Pages.

- The repository and its Actions logs are public: never commit or log names, codes, addresses, keys or progress data.
- `npm test`, `npm run validate`, `npm run build`; `npm run test:rules` needs Java; `scripts/e2e.cjs` needs `npm run preview`.
- `VITE_DEMO=1` (or an empty `src/firebase-config.json`) builds demo mode (local storage only); use it for `scripts/e2e.cjs`.
- Words she misses come back more (`need` in `shared/stats.mjs`, `src/engine/round.ts`): twice in the same round, first and double in the next rounds, shown again before being asked, and with fewer new words meanwhile. It fades as she answers right.
- No punishment in the game: no lives, timers or lost progress.
- Pictures: words in `public/art/<id>.png`, treasures in `public/art/treasure/` (Fluent Emoji 3D, MIT, `npm run art`). Creatures and scenery are original SVG in `src/world/`; never set `transform-box` on elements that also have an SVG `transform` attribute.
- All speech, Hebrew and English, is made by one service, Google Gemini TTS through Speko (provider `google-tts:gemini-3.8-flash-tts`, voice `Sulafat`), when a text is added. `src/data/voice.json` maps each text to its mp3, found by its letters alone, so no key is in the site and it works offline. Plain spelling is read correctly; niqqud is respected, so add it only to a word that could be read in two ways (לָךְ, שֶׁלָּךְ, שָׁמַעַתְּ, לַפָּנִים). A new or changed `say()` text needs a recording (`npm run voice`, tests check it); never put a child's name in one. Speak to one girl (feminine singular), in short everyday sentences. The phone's own voice is only a fallback. A wrong answer gets only a sound, never a spoken sentence.
- Every action in the game gets a visible and audible reaction (`src/fx/`). Animate only transform and opacity where possible, for iPhone speed.
- Coins are derived (finished turns plus memory bonuses, less what was bought), never stored. The shop catalogue is `src/engine/fashion.ts`; its drawings are original SVG in `src/world/Fashion.tsx`, in the creatures' shared 240x260 space. Never raise a price of an item that is already live: it would take coins away.
- Weekly: week file N (`src/data/weeks/`), and shop items and treasures marked `week: N`, open on its Tuesday by the phone's date (`src/words.ts`). The creature's stage is 1 + the weeks whose words are all learned, plus a saved bonus (`users/{uid}/state/weekly`) so a girl who had grown under the old word-count rule never shrinks. Never change an open week's words or reorder treasures that are already found; only append.
