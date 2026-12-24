# Word creatures

Hebrew (RTL) English-learning PWA for young children. Preact + Vite, Firebase, GitHub Pages.

- The repository and its Actions logs are public: never commit or log names, codes, addresses, keys or progress data.
- `npm test`, `npm run validate`, `npm run build`; `npm run test:rules` needs Java; `scripts/e2e.cjs` needs `npm run preview`.
- `VITE_DEMO=1` (or an empty `src/firebase-config.json`) builds demo mode (local storage only); use it for `scripts/e2e.cjs`.
- Words she misses come back more (`need` in `shared/stats.mjs`, `src/engine/round.ts`): twice in the same round, first and double in the next rounds, shown again before being asked, and with fewer new words meanwhile. It fades as she answers right.
- No punishment in the game: no lives, timers or lost progress.
- Pictures: words in `public/art/<id>.png`, treasures in `public/art/treasure/` (Fluent Emoji 3D, MIT, `npm run art`). Creatures and scenery are original SVG in `src/world/`; never set `transform-box` on elements that also have an SVG `transform` attribute.
- Spoken Hebrew is recorded: `src/data/voice.json` maps text to an mp3 (Speko, provider `soniox:tts-rt-v2`, voice `Nina`), found by its letters alone. Give the voice plain spelling: full niqqud makes it misread (תפוח became "tapucha"). Add niqqud only to a single word that would otherwise be read wrongly or as masculine (לָךְ, שֶׁלָּךְ, שָׁמַעַתְּ, לַפָּנִים), never to a word ending in ח or ע. A new or changed `say({ he })` needs a recording (`npm run voice`, tests check it); never put a child's name in one. Speak to one girl (feminine singular), in short everyday sentences. English is read by the phone.
- Every action in the game gets a visible and audible reaction (`src/fx/`). Animate only transform and opacity where possible, for iPhone speed.
- Coins are derived (finished turns plus memory bonuses, less what was bought), never stored. The shop catalogue is `src/engine/fashion.ts`; its drawings are original SVG in `src/world/Fashion.tsx`, in the creatures' shared 240x260 space. Never raise a price of an item that is already live: it would take coins away.
