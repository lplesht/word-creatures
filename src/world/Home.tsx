import { bossState, creatureStage, SPECIES, STAGE_WORDS, type Species } from '../engine/world';
import { isMastered } from '../engine/srs';
import type { Profile, Progress } from '../store/types';
import { say, unlockSpeech } from '../ui/speech';
import { Creature, Monster } from './Creature';

export function EggChoice({ onPick }: { onPick(s: Species): void }) {
  return (
    <main class="screen">
      <h2>בחרי ביצה. מי יבקע ממנה?</h2>
      <div class="eggs">
        {SPECIES.map((s) => (
          <button key={s} class="card" data-egg={s} onClick={() => { unlockSpeech(); say({ he: 'איזה כיף! נשחק ונבקיע את הביצה' }); onPick(s); }}>
            <Creature species={s} stage={0} size={110} />
          </button>
        ))}
      </div>
    </main>
  );
}

interface Props {
  profile: Profile;
  progress: Progress;
  onPlay(): void;
  onBoss(): void;
  onAlbum(): void;
  onSwitch(): void;
}

export function Home({ profile, progress, onPlay, onBoss, onAlbum, onSwitch }: Props) {
  const rounds = progress.sessions.filter((s) => s.done).length;
  const stage = creatureStage(progress.words, rounds);
  const mastered = Object.values(progress.words).filter(isMastered).length;
  const goal = STAGE_WORDS.find((n) => n > mastered);
  const boss = bossState(progress.sessions, progress.world.lastBossWeek);
  return (
    <main class="screen home">
      <h2>היי {profile.firstName}! 👋</h2>
      <Creature species={progress.world.species!} stage={stage} size={230} />
      <p class="growth">
        {stage === 0 ? 'משחק אחד והביצה תבקע!' : goal ? <>עוד <b dir="ltr">{goal - mastered}</b> מילים והחבר שלך יגדל ✨</> : 'החבר שלך גדל לגמרי! 👑'}
      </p>
      <button class="big go" onClick={() => { unlockSpeech(); onPlay(); }}>🎈 משחקים!</button>
      {boss.ready && (
        <button class="big boss" onClick={() => { unlockSpeech(); onBoss(); }}>
          <Monster size={48} /> מפלצת הבלבולים הגיעה!
        </button>
      )}
      <button class="big" onClick={onAlbum}>📒 המדבקות שלי</button>
      <button class="link" onClick={onSwitch}>החלפת שחקנית</button>
    </main>
  );
}
