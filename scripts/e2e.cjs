// Plays the app in demo mode on an iPhone-sized screen. Run `VITE_DEMO=1 npm run build && npm run preview` first.
const { chromium, devices } = require('playwright');
const { mkdirSync } = require('node:fs');

const URL = process.env.APP_URL ?? 'http://localhost:4173/word-creatures/';

(async () => {
  mkdirSync('e2e-shots', { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ ...devices['iPhone 13'] });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (name) => page.screenshot({ path: `e2e-shots/${name}.png` });
  const code = async (digits = '1234') => {
    for (const d of digits) await page.click(`.keypad button:text-is("${d}")`);
    await page.click('.keypad .ok');
  };

  async function playRound() {
    for (let step = 0; step < 80 && !(await page.$('.screen.end')); step++) {
      await page.waitForSelector('.turn, .screen.end');
      if (await page.$('.screen.end')) break;
      const prompt = await page.textContent('.turn .prompt');
      if (!kinds.has(prompt)) {
        kinds.add(prompt);
        await shot(`04-game-${kinds.size}`);
      }
      const turn = await page.$('.turn');
      if (await page.$('.introCard')) {
        await page.click('.turn .go');
      } else if (await page.$('.memory')) {
        const ids = [...new Set(await page.$$eval('[data-pair]', (els) => els.map((e) => e.dataset.pair)))];
        for (const id of ids) {
          for (const i of [0, 1]) await page.locator(`[data-pair="${id}"]`).nth(i).click();
          await page.waitForTimeout(900);
        }
        await page.waitForTimeout(1200);
      } else {
        const options = await page.$$eval('[data-option]', (els) => els.map((e) => e.dataset.option));
        for (const option of options) {
          await page.click(`[data-option="${option}"]`, { force: true });
          if (await page.$('.turn .go')) await page.click('.turn .go');
          if (await page.$('.card.right')) break;
        }
        await page.waitForTimeout(1900);
      }
      await turn.dispose();
    }
    await page.waitForSelector('.screen.end');
  }

  await page.goto(URL);
  await page.fill('#name', 'בדיקה');
  await shot('01-login');
  await page.click('text=המשך');
  await shot('01b-code');
  await code();
  await shot('02-egg');
  await page.click('[data-egg="fluff"]');
  await shot('03-home');
  await page.click('text=משחקים!');

  const kinds = new Set();
  await playRound();
  await shot('05-end');
  await page.click('text=חזרה הביתה');
  await shot('06-home-after');
  await page.click('text=המדבקות שלי');
  await shot('07-album');
  await page.click('[aria-label="חזרה"]');
  await page.click('text=החלפת שחקנית');
  await page.click('text=להורים');
  await code('123456');
  await page.waitForSelector('.parent section');
  await page.click('summary >> nth=1');
  await shot('08-parent');

  // A week later: words at every level and three rounds played, so the boss is here.
  await page.click('[aria-label="יציאה"]');
  await page.evaluate(() => {
    const [child] = JSON.parse(localStorage.getItem('wc:children'));
    const d = new Date();
    const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const words = {};
    ['dog', 'cat', 'fish', 'bird', 'apple', 'banana', 'milk', 'sun', 'ball', 'car'].forEach((id, i) => {
      const box = 2 + (i % 4);
      words[id] = { box, peak: box, due: today, correct: 3, wrong: 0, recent: [true, true, true] };
    });
    const sessions = [1, 2, 3].map((n) => ({ id: `s${n}`, date: today, start: n, activeSec: 300, turns: 14, correct: 12, done: true, boss: false }));
    localStorage.setItem(`wc:progress:${child.uid}`, JSON.stringify({ words, sessions, world: { species: 'drake' } }));
  });
  await page.click('text=בדיקה');
  await code();
  await shot('09-home-boss');
  await page.click('text=משחקים!');
  await playRound();
  await page.click('text=חזרה הביתה');
  await page.click('text=מפלצת הבלבולים', { force: true }); // the button wiggles forever
  await shot('10-boss');
  await playRound();
  await shot('11-boss-won');

  console.log(`Played ${kinds.size} different screens; errors: ${errors.length}`);
  errors.forEach((e) => console.log(e));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
