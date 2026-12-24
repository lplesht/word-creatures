# Word creatures

Hebrew (RTL) English-learning PWA for young children. Preact + Vite, Firebase, GitHub Pages.

- The repository and its Actions logs are public: never commit or log names, codes, addresses, keys or progress data.
- `npm test`, `npm run validate`, `npm run build`; `npm run test:rules` needs Java; `scripts/e2e.cjs` needs `npm run preview`.
- `VITE_DEMO=1` (or an empty `src/firebase-config.json`) builds demo mode (local storage only); use it for `scripts/e2e.cjs`.
- No punishment in the game: no lives, timers or lost progress.
- Pictures: words in `public/art/<id>.png`, treasures in `public/art/treasure/` (Fluent Emoji 3D, MIT, `npm run art`). Creatures and scenery are original SVG in `src/world/`; never set `transform-box` on elements that also have an SVG `transform` attribute.
- Every action in the game gets a visible and audible reaction (`src/fx/`). Animate only transform and opacity where possible, for iPhone speed.
