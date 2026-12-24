import { say } from '../ui/speech';
import { byId } from '../words';

export function Intro({ wordId, onDone }: { wordId: string; onDone(): void }) {
  const word = byId.get(wordId)!;
  return (
    <div class="turn">
      <p class="prompt">מילה חדשה! הקשיבי וחזרי בקול</p>
      <button class="introCard" onClick={() => say({ en: word.en }, { he: word.he })}>
        <span class="hero">{word.emoji}</span>
        <span class="en" dir="ltr">{word.en}</span>
        <span class="hebrew">{word.he}</span>
        <span class="mid">🔊</span>
      </button>
      <button class="big go" onClick={onDone}>אמרתי! ➜</button>
    </div>
  );
}
