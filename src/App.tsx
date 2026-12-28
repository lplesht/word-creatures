import { useEffect, useRef, useState } from 'preact/hooks';
import { localDate } from '../shared/stats.mjs';
import { buildBossRound, buildRound, type Turn } from './engine/round';
import { answer, introduce } from './engine/srs';
import { buy, coins, fashionById } from './engine/fashion';
import { inSlot, toggleTreasure, treasuresFound } from './engine/treasure';
import { MAX_STAGE, allLearned, growth, seenBefore, stageOf, unseenGrowth, weekStart, weeklyStart } from './engine/world';
import { sfx, unlockSfx } from './fx/sfx';
import { Round, type Tally } from './games/Round';
import { Dashboard } from './parent/Dashboard';
import { store } from './store';
import type { Profile, Progress } from './store/types';
import { Login } from './ui/Login';
import { say, unlockSpeech } from './ui/speech';
import { openWords, WORDS } from './words';
import { Album, hasSticker } from './world/Album';
import { Letters } from './world/Letters';
import { Finale, GrowthParty, type Prize } from './world/Finale';
import { EggChoice, Home } from './world/Home';
import { Shop } from './world/Shop';
import { Treasures } from './world/Treasures';

type View =
  | { name: 'home' }
  | { name: 'album' }
  | { name: 'letters' }
  | { name: 'round'; turns: Turn[]; boss: boolean; id: string; start: number }
  | { name: 'treasures' }
  | { name: 'shop' }
  | ({ name: 'end' } & Prize);

const Loading = () => <main class="screen loading"><i /><i /><i /></main>;

export function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [view, setView] = useState<View>({ name: 'home' });
  const [starting, setStarting] = useState(true);
  // The latest progress, readable from callbacks that fire between renders.
  const data = useRef<Progress | null>(null);
  const before = useRef({ stage: 0, growth: 0, stickers: new Set<string>() });

  const update = (next: Progress) => {
    data.current = next;
    setProgress(next);
  };

  async function enter(p: Profile) {
    setProfile(p);
    setView({ name: 'home' });
    if (p.role !== 'child') return;
    const loaded = await store.load(p.uid);
    // Once per child, when weekly stages begin: a creature that already grew keeps its size. It goes in a document of its own.
    if (loaded.weekly === undefined) {
      loaded.weekly = weeklyStart(loaded.words, loaded.sessions.filter((s) => s.done).length);
      store.saveWeekly(p.uid, loaded.weekly);
    }
    if (loaded.seen === undefined) {
      loaded.seen = seenBefore(loaded);
      store.saveSeen(p.uid, loaded.seen);
    }
    update(loaded);
    if (loaded.world.species) say({ he: 'שלום! בואי נשחק!' });
  }

  // One listener for the whole app: any tap unlocks sound, and every button answers with a click.
  useEffect(() => {
    const onTap = (e: Event) => {
      unlockSfx();
      unlockSpeech();
      if ((e.target as Element).closest('.big, .icon, .chunk, .tile, .keypad button')) sfx.tap();
    };
    document.addEventListener('click', onTap, true);
    return () => document.removeEventListener('click', onTap, true);
  }, []);

  useEffect(() => {
    store
      .resume()
      .then((p) => p && enter(p))
      .catch((e) => console.error('resume failed', e.code ?? e.message))
      .finally(() => setStarting(false));
  }, []);

  // Reopened, maybe on another day: draw again, as the creature may have grown meanwhile.
  const [, redraw] = useState(0);
  useEffect(() => {
    const back = () => document.visibilityState === 'visible' && redraw((n) => n + 1);
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);

  async function leave() {
    await store.signOut();
    setProfile(null);
    setProgress(null);
    data.current = null;
  }

  if (starting) return <Loading />;
  if (!profile) return <Login onLogin={enter} />;
  if (profile.role === 'parent') return <Dashboard onExit={leave} />;
  if (!progress) return <Loading />;

  const uid = profile.uid;
  const stickersOf = (p: Progress) => WORDS.filter((w) => hasSticker(p.words[w.id])).map((w) => w.id);

  if (!progress.world.species) {
    return (
      <EggChoice
        onPick={(species) => {
          const world = { ...progress.world, species };
          store.saveWorld(uid, world);
          update({ ...progress, world });
        }}
      />
    );
  }

  function start(boss: boolean) {
    const p = data.current!;
    const turns = (boss ? buildBossRound : buildRound)(openWords(), p.words, localDate());
    if (!turns.length) return;
    before.current = { stage: stageOf(p), growth: growth(p.words), stickers: new Set(stickersOf(p)) };
    const now = Date.now();
    setView({ name: 'round', turns, boss, id: String(now), start: now });
  }

  /** Saved only once she has seen the party, so one that was cut short is played again. */
  function sawGrowth(stage: number) {
    store.saveSeen(uid, stage);
    update({ ...data.current!, seen: stage });
  }

  function saveWord(id: string, stat: Progress['words'][string]) {
    store.saveWord(uid, id, stat);
    update({ ...data.current!, words: { ...data.current!.words, [id]: stat } });
  }

  function progressed(v: Extract<View, { name: 'round' }>, tally: Tally) {
    const p = data.current!;
    const session = { id: v.id, start: v.start, date: localDate(new Date(v.start)), boss: v.boss, ...tally };
    const next = { ...p, sessions: [...p.sessions.filter((s) => s.id !== v.id), session] };
    store.saveSession(uid, session);
    if (!tally.done) return update(next);
    const found = treasuresFound(uid, next.sessions);
    const treasure = found.length > treasuresFound(uid, p.sessions).length ? found[found.length - 1] : undefined;
    next.world = { ...p.world };
    if (v.boss) next.world.lastBossWeek = weekStart();
    // A new treasure goes on by itself, but never takes off something she bought.
    if (treasure && !fashionById.has(inSlot(p.world.wearing, treasure.slot) ?? '')) next.world.wearing = toggleTreasure((p.world.wearing ?? []).filter((id) => id !== treasure.id), treasure.id);
    store.saveWorld(uid, next.world);
    update(next);
    const stickers = stickersOf(next).filter((id) => !before.current.stickers.has(id));
    setView({ name: 'end', boss: v.boss, from: Math.min(before.current.stage, p.seen ?? MAX_STAGE), to: stageOf(next), stickers, stars: tally.turns, bonus: tally.bonus, treasure, growth: [stageOf(next) > before.current.stage && before.current.stage ? 0 : before.current.growth, growth(next.words)], learned: allLearned(next.words) });
  }

  if (view.name === 'round') {
    return (
      <Round
        key={view.id}
        turns={view.turns}
        boss={view.boss}
        species={progress.world.species}
        stage={stageOf(progress)}
        wearing={progress.world.wearing}
        known={Object.keys(progress.words)}
        onIntro={(id) => !data.current!.words[id] && saveWord(id, introduce(localDate()))}
        onAnswer={(id, ok) => saveWord(id, answer(data.current!.words[id] ?? introduce(localDate()), ok, localDate()))}
        onProgress={(t) => progressed(view, t)}
        onExit={() => setView({ name: 'home' })}
      />
    );
  }
  const species = progress.world.species;
  const home = () => setView({ name: 'home' });
  if (view.name === 'letters') return <Letters species={species} stage={stageOf(progress)} wearing={progress.world.wearing ?? []} onBack={home} />;
  if (view.name === 'album') return <Album stats={progress.words} species={species} onBack={home} />;
  if (view.name === 'treasures') {
    return (
      <Treasures
        owned={treasuresFound(uid, progress.sessions)}
        wearing={progress.world.wearing ?? []}
        species={species}
        stage={stageOf(progress)}
        onToggle={(id) => {
          const world = { ...data.current!.world, wearing: toggleTreasure(data.current!.world.wearing ?? [], id) };
          store.saveWorld(uid, world);
          update({ ...data.current!, world });
        }}
        onBack={home}
      />
    );
  }
  const setWorld = (world: Progress['world']) => {
    store.saveWorld(uid, world);
    update({ ...data.current!, world });
  };
  if (view.name === 'shop') {
    return (
      <Shop
        coins={coins(progress.sessions, progress.world)}
        bought={progress.world.bought ?? []}
        wearing={progress.world.wearing ?? []}
        species={species}
        stage={stageOf(progress)}
        onBuy={(id) => setWorld(buy(data.current!.world, data.current!.sessions, id, toggleTreasure))}
        onToggle={(id) => setWorld({ ...data.current!.world, wearing: toggleTreasure(data.current!.world.wearing ?? [], id) })}
        onBack={home}
      />
    );
  }
  if (view.name === 'end') return <Finale {...view} species={species} wearing={progress.world.wearing} onHome={home} onAgain={() => start(false)} onGrown={sawGrowth} />;
  const grew = unseenGrowth(progress);
  if (grew) return <GrowthParty species={species} from={grew[0]} to={grew[1]} wearing={progress.world.wearing} onNext={() => { sfx.tap(); sawGrowth(grew[1]); }} />;
  return (
    <Home
      profile={profile}
      progress={progress}
      onPlay={() => start(false)}
      onBoss={() => start(true)}
      onAlbum={() => setView({ name: 'album' })}
      onTreasures={() => setView({ name: 'treasures' })}
      onLetters={() => setView({ name: 'letters' })}
      onShop={() => setView({ name: 'shop' })}
      onSwitch={leave}
      onDemoCoins={store.demo ? () => {
        const now = Date.now();
        const gift = { id: String(now), start: now, date: localDate(), activeSec: 0, turns: 300, correct: 0, done: true, boss: false };
        store.saveSession(uid, gift);
        update({ ...data.current!, sessions: [...data.current!.sessions, gift] });
        setView({ name: 'shop' });
      } : undefined}
    />
  );
}
