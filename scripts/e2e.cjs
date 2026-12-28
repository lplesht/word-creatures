// Plays the app in demo mode on iPhone-sized screens: a first day, a later day and a boss round, side by side.
// Run `VITE_DEMO=1 npm run build && npm run preview` first.
const { chromium, devices } = require('playwright');
const { mkdirSync } = require('node:fs');

const URL = process.env.APP_URL ?? 'http://localhost:4173/word-creatures/';

const SHOTS = process.env.SHOTS ?? 'e2e-shots';
const device = devices[process.env.DEVICE ?? 'iPhone 13'];

const kinds = new Set();
let reminded = false;
const errors = [];

async function open(browser) {
  // Each player has a separate browser context, so nothing is shared between them. Full screen, as when installed.
  const context = await browser.newContext({ ...device, viewport: device.screen ?? device.viewport });
  const page = await context.newPage();
  // Everything is recorded, so the phone's own voice should never be needed.
  await page.addInitScript(() => {
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => {
      if (u.text.trim()) console.error(`no recording: ${u.text}`);
      speak(u);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { window.clips = (window.clips ?? 0) + 1; return start.apply(this, a); };
  });
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
  const code = async (digits = '1234') => {
    for (const d of digits) await page.click(`.keypad button:text-is("${d}")`);
    await page.click('.keypad .ok');
  };

  const cheered = new Set();
  const kind = () => page.$eval('.turn', (t) => t.className.split(' ')[1] ?? t.firstElementChild.className.split(' ')[0]);

  async function playRound() {
    for (let step = 0; step < 80 && !(await page.$('.screen.end')); step++) {
      await page.waitForSelector('.turn, .screen.end');
      if (await page.$('.screen.end')) break;
      const prompt = await page.textContent('.prompt');
      if (!kinds.has(prompt)) {
        kinds.add(prompt);
        await page.waitForTimeout(600);
        await shot(`04-${await kind()}`);
      }
      if (await page.evaluate(() => document.documentElement.scrollWidth > screen.width)) errors.push(`too wide: ${prompt}`);
      const turn = await page.$('.turn');
      if (await page.$('.introCard')) {
        if ((await page.textContent('.introCard .ribbon')).includes('ניזכר')) { reminded = true; await shot('05-again'); }
        await page.click('.turn .go', { force: true });
        await page.waitForTimeout(1100);
      } else if (await page.$('.memory')) {
        const ids = [...new Set(await page.$$eval('[data-pair]', (els) => els.map((e) => e.dataset.pair)))];
        for (const id of ids) {
          for (const i of [0, 1]) await page.locator(`[data-pair="${id}"]`).nth(i).click();
          await page.waitForTimeout(900);
        }
        await page.waitForTimeout(2700);
      } else {
        const options = await page.$$eval('[data-option]', (els) => els.map((e) => e.dataset.option));
        for (const option of options) {
          await page.click(`[data-option="${option}"]`, { force: true });
          if (await page.$('.turn .go')) await page.click('.turn .go');
          if (await page.$('.card.right')) break;
        }
        await page.waitForTimeout(450);
        if (!cheered.has(prompt)) {
          cheered.add(prompt);
          await shot(`04-${await kind()}-right`);
        }
        await page.waitForTimeout(2600);
      }
      await turn.dispose();
    }
    await page.waitForSelector('.screen.end');
  }

  /** Hatching or growing, then the chest, then the summary. */
  async function finale(name) {
    if (await page.$('.growing')) {
      await page.waitForTimeout(2000);
      await shot(`${name}-a-growing`);
      await page.waitForSelector('.next:not([disabled])');
      await page.waitForTimeout(700);
      await shot(`${name}-b-grown`);
      await page.click('.next', { force: true });
    }
    await page.click('.chest', { force: true });
    await page.waitForSelector('.next:not([disabled])');
    await page.waitForTimeout(900);
    await shot(`${name}-c-chest`);
    await page.click('.next', { force: true });
    await page.waitForTimeout(3000);
    await shot(`${name}-d-summary`);
  }

  return { page, shot, code, playRound, finale };
}

async function firstDay(browser) {
  const { page, shot, code, playRound, finale } = await open(browser);
  await page.goto(URL);
  await page.fill('#name', 'בדיקה');
  await shot('01-login');
  await page.click('text=המשך');
  await shot('01b-code');
  await code();
  await page.waitForTimeout(1200);
  await shot('02-egg');
  await page.click('[data-egg="fluff"]', { force: true });
  await page.click('.eggChoice .go', { force: true });
  await page.waitForSelector('.home');
  await page.waitForTimeout(900);
  await shot('03-home');
  await page.click('.play', { force: true });

  await playRound();
  await finale('05');
  await page.click('text=חזרה הביתה');
  await page.waitForTimeout(700);
  await page.click('.creatureTap', { force: true });
  await page.waitForTimeout(400);
  await shot('06-home-after');
  await page.click('.shopDoor', { force: true });
  await page.waitForTimeout(700);
  await page.click('[role=tab] >> text=לק');
  await page.click('[data-item="nailspink"]');
  await page.waitForTimeout(300);
  await shot('12-shop-trying');
  await page.click('.buy');
  await page.waitForTimeout(900);
  await shot('12-shop-painting');
  await page.waitForSelector('.creature:not(.dressing)');
  await page.waitForTimeout(2700);
  await shot('12-shop-bought');
  if (!(await page.$('[data-item="nailspink"] .mine'))) errors.push('the first item could not be bought');
  await page.click('[role=tab] >> text=בגדים');
  await page.click('[data-item="princess"]');
  await page.waitForTimeout(900);
  await shot('12-shop-later');
  for (const [tab, item] of [['תכשיטים', 'flowercrown'], ['איפור', 'butterfly']]) {
    await page.click(`[role=tab] >> text=${tab}`);
    await page.click(`[data-item="${item}"]`);
    await page.waitForTimeout(800);
    await shot(`12-shop-${item}`);
  }
  await page.click('[aria-label="חזרה"]');
  await page.click('.chunk >> text=אוצרות');
  await page.waitForTimeout(900);
  await shot('06b-treasures');
  await page.click('[aria-label="חזרה"]');
  await page.click('.chunk >> text=מדבקות');
  await page.waitForTimeout(900);
  await shot('07-album');
  await page.click('[aria-label="חזרה"]');
  await page.click('text=החלפת שחקנית');
  await page.click('text=להורים');
  await code('123456');
  await page.waitForSelector('.parent section');
  await page.waitForSelector('.wordBars li');
  await shot('08-parent');
}

/** A child with words at every level and three rounds behind her, so the boss is waiting. */
async function returning(browser, species) {
  const player = await open(browser);
  const { page, code } = player;
  await page.goto(URL);
  await page.fill('#name', 'בדיקה');
  await page.click('text=המשך');
  await code();
  await page.waitForSelector('.eggs');
  await page.evaluate((species) => {
    const [child] = JSON.parse(localStorage.getItem('wc:children'));
    const d = new Date();
    const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const words = {};
    ['dog', 'cat', 'fish', 'bird', 'apple', 'banana', 'milk', 'sun', 'ball', 'car'].forEach((id, i) => {
      const box = 2 + (i % 4);
      words[id] = { box, peak: box, due: today, correct: 3, wrong: 0, recent: [true, true, true] };
      // One word she keeps missing: it is shown again before it is asked.
      if (id === 'cat') words[id] = { ...words[id], box: 1, wrong: 4, recent: [false, false, false, false] };
    }, species);
    const sessions = [1, 2, 3].map((n) => ({ id: `s${n}`, date: today, start: n, activeSec: 300, turns: 14, correct: 12, done: true, boss: false }));
    localStorage.setItem(`wc:progress:${child.uid}`, JSON.stringify({ words, sessions, world: { species } }));
  }, species);
  await page.reload();
  await page.waitForSelector('.home');
  await page.waitForTimeout(900);
  return player;
}

/** The creature grew while she was away: a party before the home screen, only once. */
async function grewAway(browser) {
  const { page, shot } = await returning(browser, 'bubble');
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('wc:progress:'));
    const p = JSON.parse(localStorage.getItem(key));
    for (const id of ['house', 'book', ...Object.keys(p.words)]) p.words[id] = { ...p.words.dog, peak: 4 };
    localStorage.setItem(key, JSON.stringify({ ...p, seen: 1 }));
  });
  await page.reload();
  await page.waitForSelector('.surprise');
  await page.waitForTimeout(700);
  await shot('13-surprise');
  await page.click('.next', { force: true });
  await page.waitForSelector('.growing.after');
  await page.waitForTimeout(1800);
  await shot('13-party');
  await page.click('.next', { force: true });
  await page.waitForSelector('.home');
  await page.reload();
  await page.waitForSelector('.home, .surprise');
  if (await page.$('.surprise')) errors.push('the growing party was shown twice');
}

async function laterDay(browser) {
  const { page, shot, playRound, finale } = await returning(browser, 'drake');
  await shot('09-home-boss');
  await page.click('.play', { force: true });
  await playRound();
  await finale('09');
}

async function bossRound(browser) {
  const { page, shot, playRound, finale } = await returning(browser, 'owl');
  await page.click('.boss', { force: true });
  await page.waitForTimeout(700);
  await shot('10-boss');
  await playRound();
  await finale('11');
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const results = await Promise.allSettled([firstDay(browser), laterDay(browser), bossRound(browser), grewAway(browser)]);
  results.forEach((r) => r.status === 'rejected' && errors.push(String(r.reason)));
  if (!reminded) errors.push('the missed word was not shown again');
  console.log(`Played ${kinds.size} different screens; errors: ${errors.length}`);
  errors.forEach((e) => console.log(e));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
