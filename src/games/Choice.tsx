import { useState } from 'preact/hooks';
import type { Turn } from '../engine/round';
import { say } from '../ui/speech';
import { byId, type Word } from '../words';

export type ChoiceTurn = Extract<Turn, { options: string[] }>;

export const PROMPTS: Record<ChoiceTurn['kind'], string> = {
  hearPick: 'מה שמעת? לחצי על התמונה',
  feed: 'החבר שלך רוצה משהו! מה הוא ביקש?',
  picToWord: 'איך קוראים לזה באנגלית? הקשיבי ובחרי',
  heToEn: 'איך אומרים את זה באנגלית?',
  enToHe: 'מה זה אומר בעברית?',
  firstLetter: 'באיזו אות זה מתחיל?',
  letterCase: 'מצאי את האות הקטנה',
};

/** What the child hears when the turn opens, and again when she taps the speaker. */
export function cue(turn: ChoiceTurn, word: Word) {
  if (turn.kind === 'heToEn') return [{ he: word.he }];
  if (turn.kind === 'picToWord') return [];
  if (turn.kind === 'letterCase') return [{ en: `${word.en[0]}.` }, { en: word.en }];
  return [{ en: word.en }];
}

interface Props {
  turn: ChoiceTurn;
  onFirstTry(ok: boolean): void;
  onSolved(): void;
  onTap(): void;
}

export function Choice({ turn, onFirstTry, onSolved, onTap }: Props) {
  const word = byId.get(turn.wordId)!;
  const [wrong, setWrong] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const soundCards = turn.kind === 'picToWord' || turn.kind === 'heToEn';
  const letters = turn.kind === 'firstLetter' || turn.kind === 'letterCase';
  const answer = turn.options[turn.answerIndex];

  function choose(option: string) {
    if (solved) return;
    onTap();
    if (!wrong.length) onFirstTry(option === answer);
    if (option === answer) {
      setSolved(true);
      say({ en: word.en }, { he: word.he });
      setTimeout(onSolved, 1600);
    } else {
      setWrong([...wrong, option]);
      setPicked(null);
      say({ he: 'כמעט! ננסי שוב' }, ...cue(turn, word));
    }
  }

  function card(option: string) {
    const other = byId.get(option);
    const state = solved && option === answer ? ' right' : wrong.includes(option) ? ' wrong' : picked === option ? ' picked' : '';
    const props = { key: option, class: `card${state}`, disabled: wrong.includes(option), 'data-option': option };
    if (soundCards) {
      return (
        <button {...props} onClick={() => { onTap(); setPicked(option); say({ en: other!.en }); }}>
          <span class="mid">🔊</span>
          <span class="en small" dir="ltr">{other!.en}</span>
        </button>
      );
    }
    return (
      <button {...props} onClick={() => choose(option)}>
        {letters ? (
          <span class="letter" dir="ltr">{option}</span>
        ) : turn.kind === 'enToHe' ? (
          <span class="hebrew">{other!.he}</span>
        ) : (
          <span class="emoji">{other!.emoji}</span>
        )}
      </button>
    );
  }

  return (
    <div class="turn">
      <p class="prompt">{PROMPTS[turn.kind]}</p>
      <div class="stimulus">
        {(turn.kind === 'picToWord' || turn.kind === 'firstLetter') && <span class="hero">{word.emoji}</span>}
        {turn.kind === 'heToEn' && <span class="hero hebrew">{word.he}</span>}
        {turn.kind === 'enToHe' && <span class="hero en" dir="ltr">{word.en}</span>}
        {turn.kind === 'letterCase' && (
          <span class="hero en" dir="ltr">
            {word.en[0].toUpperCase()} <span class="mid">{word.emoji}</span>
          </span>
        )}
        {turn.kind !== 'picToWord' && (
          <button class="speaker" aria-label="להשמיע שוב" onClick={() => { onTap(); say(...cue(turn, word)); }}>🔊</button>
        )}
      </div>
      <div class={`options n${turn.options.length}`}>{turn.options.map(card)}</div>
      {soundCards && (
        <button class="big go" disabled={!picked || solved} onClick={() => choose(picked!)}>זה!</button>
      )}
      <p class="cheer" role="status">{solved ? '🌟 כל הכבוד! 🌟' : wrong.length ? 'כמעט! ננסי שוב 💜' : ''}</p>
    </div>
  );
}
