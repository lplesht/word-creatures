import { useEffect, useRef, useState } from 'preact/hooks';
import type { Turn } from '../engine/round';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say, sayAfter } from '../ui/speech';
import { byId, spoken, type Word } from '../words';

export type ChoiceTurn = Extract<Turn, { options: string[] }>;

export const PROMPTS: Record<ChoiceTurn['kind'], string> = {
  hearPick: 'מה שמעת? פוצצי את הבועה!',
  feed: 'אני רעב! הביאי לי',
  catch: 'תפסי את מה ששמעת!',
  shadow: 'מצאי את הצל הנכון!',
  yesNo: 'זה נכון? כן או לא?',
  picToWord: 'איך קוראים לזה באנגלית? לחצי כדי לשמוע ובחרי',
  heToEn: 'איך אומרים את זה באנגלית? לחצי כדי לשמוע ובחרי',
  enToHe: 'מה זה בעברית?',
  firstLetter: 'באיזו אות זה מתחיל?',
  letterCase: 'מצאי את האות הקטנה',
};

/** What the child hears when the turn opens, and again when she taps the speaker. */
export function cue(turn: ChoiceTurn, word: Word) {
  if (turn.kind === 'heToEn') return [{ he: spoken(word) }];
  if (turn.kind === 'yesNo') return [{ en: byId.get(turn.said!)!.en }];
  if (turn.kind === 'picToWord') return [];
  if (turn.kind === 'letterCase') return [{ en: `${word.en[0]}.` }, { en: word.en }];
  return [{ en: word.en }];
}

interface Props {
  turn: ChoiceTurn;
  onFirstTry(ok: boolean): void;
  /** Called at once on a right answer, with the card that was tapped. */
  onRight(card: Element | null, first: boolean): void;
  onWrong(): void;
  /** Called when the celebration is over. */
  onSolved(): void;
  onTap(): void;
}

export function Choice({ turn, onFirstTry, onRight, onWrong, onSolved, onTap }: Props) {
  const word = byId.get(turn.wordId)!;
  const [wrong, setWrong] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const options = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const soundCards = turn.kind === 'picToWord' || turn.kind === 'heToEn';
  const letters = turn.kind === 'firstLetter' || turn.kind === 'letterCase';
  const answer = turn.options[turn.answerIndex];

  function choose(option: string) {
    if (solved) return;
    onTap();
    const first = !wrong.length;
    if (first) onFirstTry(option === answer);
    if (option === answer) {
      setSolved(true);
      onRight(options.current?.querySelector(`[data-option="${option}"]`) ?? null, first);
      sayAfter(320, { en: word.en }, { he: spoken(word) });
      timer.current = window.setTimeout(onSolved, 2700);
    } else {
      setWrong([...wrong, option]);
      setPicked(null);
      onWrong();
      sayAfter(280, { he: 'כמעט! נסי שוב' }, ...cue(turn, word));
    }
  }

  function card(option: string, i: number) {
    const other = byId.get(option);
    const state = solved
      ? option === answer ? ' right' : ' away'
      : wrong.includes(option) ? ' wrong'
        : picked === option ? ' picked'
          // After two misses the right card starts to glow.
          : wrong.length >= 2 && option === answer ? ' hint' : '';
    const props = { key: option, class: `card${state}`, disabled: wrong.includes(option), 'data-option': option, style: { '--i': i } };
    if (soundCards) {
      return (
        <button {...props} onClick={() => { onTap(); sfx.tap(); setPicked(option); say({ en: other!.en }); }}>
          <Pic name="ui/speaker" class="mini" />
          <span class="en small" dir="ltr">{other!.en}</span>
        </button>
      );
    }
    if (turn.kind === 'yesNo') {
      return <button {...props} class={`${props.class} ${option}`} onClick={() => choose(option)}>{option === 'yes' ? 'כן' : 'לא'}</button>;
    }
    return (
      <button {...props} aria-label={letters ? option : turn.kind === 'enToHe' ? other!.he : other!.en} onClick={() => choose(option)}>
        {letters ? (
          <span class="letter" dir="ltr">{option}</span>
        ) : turn.kind === 'enToHe' ? (
          <span class="hebrew">{other!.he}</span>
        ) : (
          <Pic name={option} />
        )}
      </button>
    );
  }

  return (
    <div class={`turn ${turn.kind}`}>
      <div class="stimulus">
        {solved ? (
          <p class="learned" role="status"><Pic name={word.id} /><span class="en" dir="ltr">{word.en}</span><span class="hebrew">{word.he}</span></p>
        ) : (
          <>
        {(turn.kind === 'picToWord' || turn.kind === 'firstLetter' || turn.kind === 'yesNo') && <Pic name={word.id} class="hero" />}
        {turn.kind === 'heToEn' && <><Pic name={word.id} class="beside" /><span class="sign hebrew">{word.he}</span></>}
        {turn.kind === 'enToHe' && <span class="sign en" dir="ltr">{word.en}</span>}
        {turn.kind === 'letterCase' && (
          <span class="bigLetter" dir="ltr"><span class="letter">{word.en[0].toUpperCase()}</span><Pic name={word.id} /></span>
        )}
        {turn.kind !== 'picToWord' && (
          <button class="speaker" aria-label="להשמיע שוב" onClick={() => { onTap(); say(...cue(turn, word)); }}><Pic name="ui/speaker" /></button>
        )}
          </>
        )}
      </div>
      <div class={`options n${turn.options.length}${letters ? ' blocks' : ''}`} ref={options}>{turn.options.map(card)}</div>
      {soundCards && (
        <button class="big go" disabled={!picked || solved} onClick={() => choose(picked!)}>בחרתי!</button>
      )}
    </div>
  );
}
