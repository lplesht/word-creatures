import { useEffect, useRef, useState } from 'preact/hooks';
import { localDate } from '../shared/stats.mjs';
import { buildBossRound, buildRound, type Turn } from './engine/round';
import { answer, introduce } from './engine/srs';
import { creatureStage, weekStart } from './engine/world';
import { Round, type Tally } from './games/Round';
import { Dashboard } from './parent/Dashboard';
import { store } from './store';
import type { Profile, Progress } from './store/types';
import { Login } from './ui/Login';
import { say } from './ui/speech';
import { WORDS } from './words';
import { Album, hasSticker } from './world/Album';
import { Creature } from './world/Creature';
import { EggChoice, Home } from './world/Home';

type View =
  | { name: 'home' }
  | { name: 'album' }
  | { name: 'round'; turns: Turn[]; boss: boolean; id: string; start: number }
  | { name: 'end'; boss: boolean; grew: boolean; stickers: string[] };

export function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [view, setView] = useState<View>({ name: 'home' });
  const [starting, setStarting] = useState(true);
  // The latest progress, readable from callbacks that fire between renders.
  const data = useRef<Progress | null>(null);
  const before = useRef({ stage: 0, stickers: new Set<string>() });

  const update = (next: Progress) => {
    data.current = next;
    setProgress(next);
  };

  async function enter(p: Profile) {
    setProfile(p);
    setView({ name: 'home' });
    if (p.role === 'child') update(await store.load(p.uid));
  }

  useEffect(() => {
    store
      .resume()
      .then((p) => p && enter(p))
      .catch((e) => console.error('resume failed', e.code ?? e.message))
      .finally(() => setStarting(false));
  }, []);

  async function leave() {
    await store.signOut();
    setProfile(null);
    setProgress(null);
    data.current = null;
  }

  if (starting) return <main class="screen">⏳</main>;
  if (!profile) return <Login onLogin={enter} />;
  if (profile.role === 'parent') return <Dashboard onExit={leave} />;
  if (!progress) return <main class="screen">⏳</main>;

  const uid = profile.uid;
  const stageOf = (p: Progress) => creatureStage(p.words, p.sessions.filter((s) => s.done).length);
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
    const turns = (boss ? buildBossRound : buildRound)(WORDS, p.words, localDate());
    if (!turns.length) return;
    before.current = { stage: stageOf(p), stickers: new Set(stickersOf(p)) };
    const now = Date.now();
    setView({ name: 'round', turns, boss, id: String(now), start: now });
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
    if (tally.done && v.boss) {
      next.world = { ...p.world, lastBossWeek: weekStart() };
      store.saveWorld(uid, next.world);
    }
    update(next);
    if (!tally.done) return;
    const grew = stageOf(next) > before.current.stage;
    const stickers = stickersOf(next).filter((id) => !before.current.stickers.has(id));
    setView({ name: 'end', boss: v.boss, grew, stickers });
    say({ he: v.boss ? 'ניצחת את מפלצת הבלבולים!' : grew ? 'וואו! החבר שלך גדל!' : 'כל הכבוד! שיחקת נהדר' });
  }

  if (view.name === 'round') {
    return (
      <Round
        key={view.id}
        turns={view.turns}
        boss={view.boss}
        species={progress.world.species}
        stage={stageOf(progress)}
        onIntro={(id) => !data.current!.words[id] && saveWord(id, introduce(localDate()))}
        onAnswer={(id, ok) => saveWord(id, answer(data.current!.words[id] ?? introduce(localDate()), ok, localDate()))}
        onProgress={(t) => progressed(view, t)}
        onExit={() => setView({ name: 'home' })}
      />
    );
  }
  if (view.name === 'album') return <Album stats={progress.words} onBack={() => setView({ name: 'home' })} />;
  if (view.name === 'end') {
    return (
      <main class="screen end">
        <div class="confetti" aria-hidden="true">🎉 ⭐ 🎈 ✨ 🎊</div>
        <h2>{view.boss ? 'המפלצת הפכה לחברה! 💜' : view.grew ? 'החבר שלך גדל!' : 'כל הכבוד!'}</h2>
        <Creature species={progress.world.species} stage={stageOf(progress)} size={230} />
        {view.stickers.length > 0 && (
          <>
            <p>מדבקות חדשות:</p>
            <p class="newStickers">{view.stickers.map((id) => WORDS.find((w) => w.id === id)!.emoji).join(' ')}</p>
          </>
        )}
        <button class="big go" onClick={() => setView({ name: 'home' })}>חזרה הביתה</button>
      </main>
    );
  }
  return (
    <Home
      profile={profile}
      progress={progress}
      onPlay={() => start(false)}
      onBoss={() => start(true)}
      onAlbum={() => setView({ name: 'album' })}
      onSwitch={leave}
    />
  );
}
