import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { inSlot } from '../engine/treasure';
import { fashionById } from '../engine/fashion';
import type { Species } from '../engine/world';
import { artUrl } from '../ui/Pic';
import { Back, Bag, EyeShadow, FashionDefs, FootNails, HandNails, HeadPiece, MakeUp, Neck, Outfit, Shoes, Sleeve, Tool, type Features } from './Fashion';

/** Original artwork, lit from the top left. Stage 0 is the egg, 1 sits in its shell, 4 is fully grown. */
export type Mood = 'idle' | 'happy' | 'oops' | 'eat';

type Shade = [light: string, main: string, dark: string];
interface Palette { fur: Shade; belly: Shade; accent: Shade; iris: string }

const PALETTES: Record<Species, Palette> = {
  fluff: { fur: ['#ffc48a', '#ff8a4c', '#d9552b'], belly: ['#fffaf0', '#ffeed6', '#f2c79c'], accent: ['#ff9db0', '#f0607f', '#b8385c'], iris: '#ffab2e' },
  drake: { fur: ['#a5f0a0', '#43c47a', '#148562'], belly: ['#fffbd6', '#ffe99a', '#eab54e'], accent: ['#ffe9a3', '#ffb938', '#dc7a14'], iris: '#ffd23f' },
  bubble: { fur: ['#c3f1ff', '#66c8f5', '#2b86cf'], belly: ['#ffffff', '#e2f8ff', '#a9ddf5'], accent: ['#ffb9d6', '#ff6fa8', '#cc3b80'], iris: '#48e0e0' },
  star: { fur: ['#ffffff', '#f1e8ff', '#bda6e8'], belly: ['#ffffff', '#ffeaf5', '#f3bfdc'], accent: ['#fff3b8', '#ffd04a', '#e8962a'], iris: '#c77dff' },
  owl: { fur: ['#a99bff', '#6b5bd6', '#3c2f9c'], belly: ['#fff8e8', '#ffe4bd', '#e2ae7c'], accent: ['#ffe08a', '#ffb02e', '#d9741a'], iris: '#ffc531' },
  moss: { fur: ['#efc08d', '#c98450', '#8c4f2c'], belly: ['#fffaf0', '#fbe6c8', '#dfb488'], accent: ['#c9f089', '#76c442', '#3b8a34'], iris: '#8fd14f' },
};

const INK = '#2b1640';
const HAIR = ['#ff8ac2', '#c58bff', '#7cc4ff', '#ffd76b'];

const Mirror = ({ draw }: { draw(side: 'l' | 'r'): ComponentChildren }) => (
  <>
    <g>{draw('l')}</g>
    <g transform="matrix(-1 0 0 1 240 0)">{draw('r')}</g>
  </>
);

/** Scales a part around the point where it is attached. */
const Grow = ({ x, y, by, children }: { x: number; y: number; by: number; children: ComponentChildren }) => (
  <g transform={`translate(${x} ${y}) scale(${by}) translate(${-x} ${-y})`}>{children}</g>
);

interface Paint { fur: string; belly: string; accent: string; p: Palette }

function Defs({ id, p }: { id: string; p: Palette }) {
  const ball = (name: string, [a, b, c]: Shade) => (
    <radialGradient id={`${id}${name}`} cx=".36" cy=".24" r=".9">
      <stop offset="0" stop-color={a} />
      <stop offset=".48" stop-color={b} />
      <stop offset="1" stop-color={c} />
    </radialGradient>
  );
  return (
    <defs>
      {ball('fur', p.fur)}
      {ball('belly', p.belly)}
      {ball('accent', p.accent)}
      <linearGradient id={`${id}eye`} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".25" stop-color={INK} />
        <stop offset="1" stop-color={p.iris} />
      </linearGradient>
      <radialGradient id={`${id}aura`}>
        <stop offset=".35" stop-color="#fff6b8" stop-opacity=".9" />
        <stop offset="1" stop-color="#fff6b8" stop-opacity="0" />
      </radialGradient>
    </defs>
  );
}

function Tail({ species, stage, by, c }: { species: Species; stage: number; by: number; c: Paint }) {
  if (species === 'fluff') {
    const one = (
      <>
        <path d="M140 226C190 238 238 206 232 150c-3-28-22-34-26-14-4 26-22 44-66 52z" fill={c.fur} />
        <path d="M232 150c-3-28-22-34-26-14-2 12-6 22-14 30 8 2 10 8 18 4 4 8 10 6 16 2 5-7 7-14 6-22z" fill={c.belly} />
      </>
    );
    return (
      <Grow x={140} y={210} by={by}>
        {stage >= 4 && <g transform="matrix(-1 0 0 1 240 0)"><g class="wag slow">{one}</g></g>}
        {stage >= 3 && <g transform="rotate(-26 140 210)"><g class="wag slow">{one}</g></g>}
        <g class="wag">{one}</g>
      </Grow>
    );
  }
  if (species === 'drake') {
    return (
      <Grow x={145} y={215} by={by}>
        <g class="wag">
          <path d="M136 236c44 6 78-14 74-52l-12 2c0 24-22 32-58 22z" fill={c.fur} />
          <path d="M204 194c-20-8-22-26 2-44 20 18 18 38-2 44z" fill={c.accent} />
        </g>
      </Grow>
    );
  }
  if (species === 'bubble') {
    return (
      <Grow x={145} y={215} by={by}>
        <g class="wag">
          <path d="M140 200c34-4 52-42 84-34 18 6 8 66-26 72-22 4-44 2-58-6z" fill={c.fur} />
          <path d="M224 166c18 6 8 66-26 72 14-20 22-46 26-72z" fill={c.accent} opacity=".8" />
        </g>
      </Grow>
    );
  }
  if (species === 'star') {
    return (
      <Grow x={150} y={205} by={by}>
        <g class="wag">
          {HAIR.map((h, i) => (
            <path key={h} d="M148 196c40-20 74 0 70 44-8-14-18-14-26-8-6-14-24-22-44-22z" fill={h} transform={`rotate(${i * 11 - 12} 150 205)`} />
          ))}
        </g>
      </Grow>
    );
  }
  if (species === 'moss') {
    return <g class="wag"><path d="M154 210c18-14 32-10 32 4s-16 20-34 14z" fill={c.fur} /><path d="M168 208c12-4 18 0 18 6s-8 12-20 12z" fill={c.belly} /></g>;
  }
  return null;
}

function Wings({ species, stage, c }: { species: Species; stage: number; c: Paint }) {
  const by = stage >= 4 ? 1.12 : 0.85;
  if (stage < 3 || species === 'fluff' || species === 'moss' || species === 'bubble') return null;
  return (
    <Mirror
      draw={() => (
        <Grow x={84} y={182} by={by}>
          <g class="flap">
            {species === 'drake' ? (
              <>
                <path d="M88 190C60 124 24 112-4 118c14 14 14 28 8 46 16-6 26 0 30 16 14-8 26 0 30 18z" fill={c.accent} />
                <path d="M86 188C58 146 30 128-4 118M84 190C62 168 34 160 4 164M82 192c-16-12-32-16-48-12" stroke={c.p.accent[2]} stroke-width="4" fill="none" stroke-linecap="round" />
              </>
            ) : (
              [0, 1, 2, 3].map((i) => (
                <ellipse key={i} cx={40 + i * 3} cy={184} rx={52 - i * 7} ry="15" fill={species === 'owl' ? c.fur : c.belly} stroke={species === 'owl' ? c.p.fur[2] : c.p.belly[2]} stroke-width="1.5" transform={`rotate(${44 - i * 21} 90 186)`} />
              ))
            )}
          </g>
        </Grow>
      )}
    />
  );
}

type Worn = (slot: Parameters<typeof inSlot>[1]) => string | undefined;

function Body({ species, stage, c, id, on }: { species: Species; stage: number; c: Paint; id: string; on: Worn }) {
  const foot = species === 'owl' ? c.accent : species === 'star' ? c.accent : c.fur;
  return (
    <g>
      <Mirror draw={() => <ellipse cx="99" cy="237" rx="18" ry="10" fill={foot} />} />
      <path d="M120 144c40 0 50 38 46 70-2 19-20 26-46 26s-44-7-46-26c-4-32 6-70 46-70z" fill={c.fur} />
      <ellipse cx="120" cy="208" rx="30" ry="30" fill={c.belly} />
      {species === 'drake' && [194, 206, 218].map((y) => <path key={y} d={`M97 ${y}q23 8 46 0`} stroke={c.p.belly[2]} stroke-width="2.5" fill="none" opacity=".7" />)}
      {species === 'owl' && [[106, 196], [120, 196], [134, 196], [113, 208], [127, 208], [106, 220], [120, 220], [134, 220]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 6} ${y}q6 9 12 0`} stroke={c.p.belly[2]} stroke-width="3" fill="none" stroke-linecap="round" />)}
      {species === 'moss' && <g fill="#fff6e4" opacity=".9"><circle cx="84" cy="196" r="4" /><circle cx="156" cy="196" r="4" /><circle cx="82" cy="212" r="3.4" /><circle cx="158" cy="212" r="3.4" /></g>}
      {species === 'fluff' && <path d="M88 166q8 26 16 14 6 22 16 10 10 12 16-10 8 12 16-14-32-22-64 0z" fill={c.belly} />}
      <ellipse cx="120" cy="164" rx="42" ry="10" fill={c.p.fur[2]} opacity=".35" />
      {species === 'moss' && stage >= 2 && [82, 97, 113, 128, 143, 158].map((x, i) => <ellipse key={x} cx={x} cy={170 + (i === 0 || i === 5 ? -5 : 0)} rx="12" ry="7" fill={c.accent} transform={`rotate(${i % 2 ? 24 : -24} ${x} 170)`} />)}
      <g class="w-shoes">{on('shoes') && <Shoes item={on('shoes')} id={id} />}</g>
      <g class="w-toes">{!on('shoes') && <FootNails item={on('nails')} />}</g>
      <g class="w-outfit"><Outfit item={on('outfit')} id={id} /></g>
      <g class="w-neck"><Neck item={on('neck')} id={id} /></g>
      <Mirror draw={(side) => (
        <g class={`arm ${side}`}>
          <ellipse cx="80" cy="192" rx="12" ry="22" fill={c.fur} transform="rotate(20 80 192)" />
          <g class="w-outfit"><Sleeve item={on('outfit')} id={id} /></g>
          <g class="w-nails"><HandNails item={on('nails')} /></g>
        </g>
      )} />
      <g class="w-bag"><Bag item={on('bag')} id={id} /></g>
    </g>
  );
}

function Ears({ species, stage, by, c }: { species: Species; stage: number; by: number; c: Paint }) {
  if (species === 'fluff') {
    return (
      <Mirror draw={(side) => (
        <Grow x={82} y={78} by={by}>
          <g class={`ear ${side}`}>
            <path d="M52 96C36 54 38 20 52 8c26 10 50 34 58 58z" fill={c.fur} />
            <path d="M61 80C52 54 52 34 58 27c16 9 28 23 34 37z" fill={c.accent} />
            <path d="M52 8c-7 6-11 17-11 31 8-6 16-10 25-23C62 12 57 10 52 8z" fill={c.p.fur[2]} opacity=".6" />
          </g>
        </Grow>
      )} />
    );
  }
  if (species === 'drake') {
    return (
      <>
        <Mirror draw={(side) => (
          <>
            <g class={`ear ${side}`}><path d="M66 118C38 118 16 98 12 76c12 0 18 4 24 8-2-8-2-14 2-20 18 6 34 20 40 34z" fill={c.accent} /></g>
            <Grow x={90} y={58} by={by}><path d="M78 66C62 44 60 20 74 2c4 20 18 34 32 48z" fill={c.belly} stroke={c.p.belly[2]} stroke-width="1.5" /></Grow>
          </>
        )} />
        <Grow x={120} y={56} by={by}><path d="M104 56q2-22 16-34 14 12 16 34z" fill={c.accent} /></Grow>
      </>
    );
  }
  if (species === 'bubble') {
    return (
      <Mirror draw={(side) => (
        <Grow x={62} y={106} by={by}>
          <g class={`ear ${side}`}>
            {[-34, 0, 32].map((r) => (
              <g key={r} transform={`rotate(${r} 66 106)`}>
                <path d="M70 98C46 90 24 90 2 98c20 14 44 20 68 18z" fill={c.accent} />
                {[10, 22, 34, 46].map((x, i) => <g key={x} fill={c.accent}><circle cx={x} cy={94 - i} r={5 + i} /><circle cx={x + 2} cy={105 + i} r={5 + i} /></g>)}
              </g>
            ))}
          </g>
        </Grow>
      )} />
    );
  }
  if (species === 'star') {
    return (
      <Mirror draw={(side) => (
        <g class={`ear ${side}`}>
          <path d="M64 84C52 58 54 38 62 30c18 8 32 22 36 38z" fill={c.fur} />
          <path d="M70 72c-6-14-6-22-3-27 9 5 16 13 19 21z" fill={c.belly} />
        </g>
      )} />
    );
  }
  if (species === 'owl') {
    return (
      <Mirror draw={(side) => (
        <Grow x={80} y={66} by={by}>
          <g class={`ear ${side}`}>
            <path d="M56 92C38 60 36 30 46 14c12 18 40 26 62 38z" fill={c.fur} />
            <path d="M56 70c-6-16-8-28-6-38 8 12 20 18 34 24z" fill={c.accent} opacity=".85" />
          </g>
        </Grow>
      )} />
    );
  }
  return (
    <Mirror draw={(side) => (
      <>
        {stage >= 2 && (
          <Grow x={92} y={58} by={by}>
            <path d="M94 62C88 40 74 32 72 6M84 40C70 38 60 30 56 16M76 24c6-4 10-10 12-18" stroke="#8a5a34" stroke-width="7" fill="none" stroke-linecap="round" />
            {[[72, 4, -10], [54, 14, -50], [90, 4, 30], [68, 32, -70]].map(([x, y, r]) => <path key={x} d={`M${x} ${y + 6}q-10-10 0-20 10 10 0 20z`} fill={c.accent} transform={`rotate(${r} ${x} ${y + 6})`} />)}
            {stage >= 4 && [[72, 8], [56, 20], [88, 10]].map(([x, y]) => <g key={x}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x} cy={y - 6} r="5" fill="#ff9ccb" transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r="4" fill="#ffd84a" /></g>)}
          </Grow>
        )}
        <g class={`ear ${side}`}>
          <path d="M72 100C36 104 14 86 8 62c26-4 56 4 72 22z" fill={c.fur} />
          <path d="M62 92C40 92 26 82 20 70c18-1 36 5 48 16z" fill="#ffb9a8" />
        </g>
      </>
    )} />
  );
}

function Face({ species, mood, id, c, on }: { species: Species; mood: Mood; id: string; c: Paint; on: Worn }) {
  const big = species === 'owl' ? 1.18 : 1;
  const eyeY = species === 'bubble' ? 106 : 104;
  const eyeX = species === 'bubble' ? 80 : 88;
  const mouthY = species === 'star' || species === 'moss' ? 146 : 137;
  const open = mood === 'happy' || mood === 'eat';
  const f: Features = { eyeX, eyeY, mouthY, species };
  return (
    <>
      <Mirror draw={() => <ellipse cx={eyeX - 14} cy={eyeY + 24} rx="12" ry="7" fill="#ff6f8f" opacity=".42" />} />
      <g class="w-eyes"><EyeShadow item={on('eyes')} f={f} /></g>
      <Mirror
        draw={() =>
          mood === 'happy' ? (
            <path d={`M${eyeX - 15} ${eyeY + 6}q15-24 30 0`} stroke={INK} stroke-width="7" fill="none" stroke-linecap="round" />
          ) : (
            <g transform={`translate(${eyeX} ${eyeY}) scale(${big * (mood === 'oops' ? 1.1 : 1)})`}>
              <g class="blink">
                <ellipse rx="15.5" ry="19" fill={INK} />
                <ellipse cy="3" rx="13" ry="14.5" fill={`url(#${id}eye)`} />
              </g>
            </g>
          )
        }
      />
      {/* Highlights are outside the mirror: the light comes from one side. */}
      {mood !== 'happy' && [eyeX, 240 - eyeX].map((x) => (
        <g key={x} class="blink" fill="#fff"><circle cx={x - 5} cy={eyeY - 7} r="6" /><circle cx={x + 5} cy={eyeY + 7} r="2.8" /></g>
      ))}
      {mood === 'oops' && <Mirror draw={() => <path d={`M${eyeX - 12} ${eyeY - 25}q8-9 20-9`} stroke={INK} stroke-width="5" fill="none" stroke-linecap="round" />} />}
      {species === 'owl' ? (
        <>
          {open && <path d="M109 134q11 26 22 0z" fill={c.p.accent[2]} />}
          <path d="M107 124q13-13 26 0-3 14-13 22-10-8-13-22z" fill={c.accent} />
        </>
      ) : (
        <>
          {species === 'fluff' && <path d="M109 123q11-7 22 0-3 10-11 12-8-2-11-12z" fill={INK} />}
          {(species === 'drake' || species === 'star') && <Mirror draw={() => <ellipse cx="110" cy="130" rx="3.4" ry="2.6" fill={c.p.fur[2]} />} />}
          {species === 'moss' && <path d="M106 128q14-9 28 0-3 13-14 14-11-1-14-14z" fill="#54301f" />}
          {open ? (
            <g class={mood === 'eat' ? 'chew' : ''}>
              <path d={`M101 ${mouthY}q19 6 38 0-1 24-19 24t-19-24z`} fill="#8b1f45" />
              <path d={`M108 ${mouthY + 17}q12-10 24 0-5 7-12 7t-12-7z`} fill="#ff7d92" />
              {species === 'drake' && <path d={`M105 ${mouthY + 1}l4 8 5-7zM135 ${mouthY + 1}l-4 8-5-7z`} fill="#fff" />}
            </g>
          ) : mood === 'oops' ? (
            <ellipse cx="120" cy={mouthY + 6} rx="6" ry="7" fill="#8b1f45" />
          ) : on('lips') ? null : species === 'bubble' ? (
            <path d="M96 130q24 24 48 0" stroke={INK} stroke-width="5" fill="none" stroke-linecap="round" />
          ) : (
            <path d={`M106 ${mouthY}q7 10 14 1 7 9 14-1`} stroke={INK} stroke-width="4.5" fill="none" stroke-linecap="round" />
          )}
        </>
      )}
      <MakeUp cheeks={on('cheeks')} lips={mood === 'oops' ? undefined : on('lips')} stickers={on('stickers')} f={f} smiling={open} />
    </>
  );
}

function Head({ species, stage, mood, id, by, c, on }: { species: Species; stage: number; mood: Mood; id: string; by: number; c: Paint; on: Worn }) {
  return (
    <>
      <Ears species={species} stage={stage} by={by} c={c} />
      {species === 'star' && <g class="ear l">{HAIR.map((h, i) => <path key={h} d="M70 60c-34 10-46 50-30 88 6-12 14-14 22-12-6-26 2-46 26-60z" fill={h} transform={`rotate(${i * -9 + 10} 84 70) translate(${i * 4} 0)`} />)}</g>}
      {species === 'bubble' ? (
        <path d="M120 50c52 0 80 26 80 60s-34 54-80 54-80-20-80-54 28-60 80-60z" fill={c.fur} />
      ) : species === 'fluff' ? (
        <path d="M120 44c46 0 72 26 72 60 10 10 16 18 18 28-10-2-14 0-20 2 0 6 2 10 4 16-10-2-18 0-24 4-12 10-28 14-50 14s-38-4-50-14c-6-4-14-6-24-4 2-6 4-10 4-16-6-2-10-4-20-2 2-10 8-18 18-28 0-34 26-60 72-60z" fill={c.fur} />
      ) : (
        <path d="M120 44c46 0 72 28 72 64s-30 60-72 60-72-24-72-60 26-64 72-64z" fill={c.fur} />
      )}
      {species === 'fluff' && <path d="M50 128c22-10 50-8 70 14 20-22 48-24 70-14-4 26-32 40-70 40s-66-14-70-40z" fill={c.belly} />}
      {species === 'drake' && <><ellipse cx="120" cy="141" rx="46" ry="25" fill={c.belly} /><g fill={c.p.fur[2]} opacity=".35"><circle cx="62" cy="82" r="6" /><circle cx="72" cy="70" r="4" /><circle cx="178" cy="82" r="6" /><circle cx="168" cy="70" r="4" /></g></>}
      {species === 'star' && <ellipse cx="120" cy="143" rx="42" ry="25" fill={c.belly} />}
      {species === 'moss' && <><ellipse cx="120" cy="144" rx="38" ry="24" fill={c.belly} /><g fill="#fff6e4"><circle cx="104" cy="66" r="5" /><circle cx="120" cy="60" r="5.5" /><circle cx="136" cy="66" r="5" /></g></>}
      {species === 'owl' && <Mirror draw={() => <><circle cx="88" cy="106" r="37" fill={c.belly} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d="M56 106h7" stroke={c.p.belly[2]} stroke-width="3" stroke-linecap="round" transform={`rotate(${i * 32 - 80} 88 106)`} />)}</>} />}
      {species === 'bubble' && <g fill={c.p.fur[2]} opacity=".3"><circle cx="104" cy="66" r="6" /><circle cx="122" cy="60" r="4" /><circle cx="140" cy="68" r="7" /></g>}
      <ellipse cx="92" cy="64" rx="28" ry="10" fill="#fff" opacity=".38" transform="rotate(-20 92 64)" />
      <Face species={species} mood={mood} id={id} c={c} on={on} />
      {species === 'star' && (
        <>
          <Grow x={120} y={56} by={by}>
            <path d="M106 60q8-42 14-62 6 20 14 62-14 7-28 0z" fill={c.accent} />
            <path d="M109 46q12 4 21-6M112 30q8 3 15-5M115 15q5 2 9-3" stroke={c.p.accent[2]} stroke-width="3" fill="none" stroke-linecap="round" />
          </Grow>
          {HAIR.slice(0, 3).map((h, i) => <path key={h} d="M124 50c-30-8-52 6-58 34 14-8 22-8 30-6 2-14 12-22 28-28z" fill={h} transform={`translate(${i * 7} ${i * -3}) rotate(${i * 9} 120 52)`} />)}
        </>
      )}
      {stage >= 4 && species === 'fluff' && <path d="M120 58l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff3a8" class="twinkle" />}
      {stage >= 4 && species === 'owl' && <path d="M126 52a14 14 0 1 0 8 22 12 12 0 0 1-8-22z" fill="#ffe58a" class="twinkle" />}
    </>
  );
}

const SPOTS = [[84, 98, 1], [146, 82, 0.8], [118, 134, 1.2], [70, 156, 0.9], [168, 142, 1], [104, 196, 1], [152, 194, 1.1], [116, 62, 0.7]];

function EggMark({ species }: { species: Species }) {
  if (species === 'drake') return <path d="M-14-6q14 24 28 0Q0-16-14-6z" />;
  if (species === 'bubble') return <><circle r="12" /><circle cx="-4" cy="-4" r="3.5" fill="#fff" /></>;
  if (species === 'star') return <path d="M0-14l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" />;
  if (species === 'owl') return <path d="M4-13a13 13 0 1 0 8 19A11 11 0 0 1 4-13z" />;
  if (species === 'moss') return <path d="M0-15q-17 15 0 30 17-15 0-30z" transform="rotate(30)" />;
  return <path d="M0 11C-20-4-8-16 0-6 8-16 20-4 0 11z" />;
}

function Egg({ species, id, cracked }: { species: Species; id: string; cracked: boolean }) {
  const p = PALETTES[species];
  return (
    <g>
      <clipPath id={`${id}egg`}><path d="M120 30c-48 0-78 84-78 134 0 48 32 78 78 78s78-30 78-78c0-50-30-134-78-134z" /></clipPath>
      <g clip-path={`url(#${id}egg)`}>
        <rect x="40" y="20" width="160" height="230" fill={`url(#${id}belly)`} />
        <g fill={`url(#${id}fur)`}>
          {SPOTS.map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s * 1.15}) rotate(${x % 40 - 20})`}><EggMark species={species} /></g>)}
        </g>
        <path d="M42 170q78 60 156-10v90H42z" fill={p.fur[2]} opacity=".18" />
      </g>
      <ellipse cx="92" cy="82" rx="13" ry="28" fill="#fff" opacity=".65" transform="rotate(24 92 82)" />
      {cracked && <path d="M44 140l22-14 18 20 20-24 18 24 20-22 18 20 16-18 20 14" stroke={INK} stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round" class="crackLine" />}
    </g>
  );
}

const HATS: Record<string, [x: number, y: number, size: number, turn: number]> = {
  ribbon: [138, 14, 72, 14],
  hat: [70, -30, 100, -8],
  crown: [77, -18, 86, 0],
  cap: [68, -22, 104, 0],
  blossom: [142, 26, 58, 12],
};

interface Props {
  species: Species;
  stage: number;
  size?: number;
  mood?: Mood;
  wearing?: string[];
  cracked?: boolean;
  /** A shop item that is being put on right now. Must also be in `wearing`. */
  dressing?: string;
}

export function Creature({ species, stage, size = 200, mood = 'idle', wearing, cracked = false, dressing }: Props) {
  const id = `c${useId()}`;
  const p = PALETTES[species];
  const c: Paint = { p, fur: `url(#${id}fur)`, belly: `url(#${id}belly)`, accent: `url(#${id}accent)` };
  const by = [0, 0.62, 0.8, 1, 1.12][stage];
  const scale = [1, 0.84, 0.86, 0.94, 1][stage];
  const on: Worn = (slot) => (stage > 0 ? inSlot(wearing, slot) : undefined);
  const hat = on('head');
  const glasses = on('face');
  const tool = dressing && fashionById.get(dressing)?.slot;
  const back = on('back');
  // Clothes would be hidden by the shell, so a dressed newborn has stepped out of it.
  const shell = stage === 1 && !on('outfit') && !on('shoes') && !on('bag') && !back;
  return (
    <svg class={`creature ${stage ? '' : 'egg'} ${mood}${tool ? ` dressing d-${tool}` : ''}`} width={size} height={size * 1.08} viewBox="0 0 240 260" aria-hidden="true">
      <Defs id={id} p={p} />
      {wearing?.some((x) => fashionById.has(x)) && <FashionDefs id={id} />}
      <ellipse class="shadow" cx="120" cy="245" rx="66" ry="11" fill="#1d1033" opacity=".22" />
      {stage >= 4 && <circle class="aura" cx="120" cy="140" r="140" fill={`url(#${id}aura)`} />}
      <g transform={`translate(120 244) scale(${scale}) translate(-120 -244)`}>
        <g class="hop">
          {stage === 0 ? (
            <Egg species={species} id={id} cracked={cracked} />
          ) : (
            <>
              {stage > 1 && <Tail species={species} stage={stage} by={by} c={c} />}
              <g class="w-back"><Back item={back} id={id} /></g>
              {back !== 'fairywings' && <Wings species={species} stage={stage} c={c} />}
              <g class="breathe"><Body species={species} stage={stage} c={c} id={id} on={on} /></g>
              <g class="head">
                <Head species={species} stage={stage} mood={mood} id={id} by={by} c={c} on={on} />
                {glasses && <image href={artUrl(`treasure/${glasses}`)} x="62" y="48" width="116" height="116" />}
                <g class="w-head"><HeadPiece item={hat} id={id} /></g>
                {tool && tool !== 'nails' && tool !== 'outfit' && <Tool item={dressing} />}
                {hat && HATS[hat] && <image href={artUrl(`treasure/${hat}`)} x={HATS[hat][0]} y={HATS[hat][1]} width={HATS[hat][2]} height={HATS[hat][2]} transform={`rotate(${HATS[hat][3]} ${HATS[hat][0] + HATS[hat][2] / 2} ${HATS[hat][1] + HATS[hat][2] / 2})`} />}
              </g>
              {(tool === 'nails' || tool === 'outfit') && <Tool item={dressing} />}
              {shell && (
                <g>
                  <path d="M48 200l18-17 18 19 18-19 18 19 18-19 18 19 18-19 18 17c0 32-30 48-72 48s-72-16-72-48z" fill={c.belly} />
                  <g fill={c.fur}>{[[80, 222, 0.8], [118, 226, 1], [158, 220, 0.8]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><EggMark species={species} /></g>)}</g>
                </g>
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

/** The friendly mix-up monster of the weekly challenge: it has swallowed all the letters. */
export function Monster({ size = 150, friend = false }: { size?: number; friend?: boolean }) {
  const id = `m${useId()}`;
  return (
    <svg class="creature monster" width={size} height={size * 1.08} viewBox="0 0 240 260" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".36" cy=".22" r=".95"><stop offset="0" stop-color="#e3a6ff" /><stop offset=".45" stop-color="#a052e0" /><stop offset="1" stop-color="#54209a" /></radialGradient>
        <radialGradient id={`${id}h`} cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#fff0a8" /><stop offset="1" stop-color="#ff9d2e" /></radialGradient>
      </defs>
      <ellipse class="shadow" cx="120" cy="245" rx="84" ry="11" fill="#1d1033" opacity=".25" />
      <g class="hop">
        <Mirror draw={(side) => <g class={`ear ${side}`}><path d="M66 68C36 54 26 30 34 8c14 16 40 18 62 40z" fill={`url(#${id}h)`} /></g>} />
        <Mirror draw={(side) => <g class={`arm ${side}`}><path d="M46 150C14 146-2 168 2 190c10-2 12 4 14 10 6-8 12-6 18 0 2-12 12-14 22-20z" fill={`url(#${id})`} /></g>} />
        <path d="M120 36c62 0 92 44 92 104 6 8 8 16 6 26l-10-3c0 14 2 26 8 40l-14-4-2 26-17-14-12 25-17-18-15 24-17-23-18 23-14-24-17 18-12-25-17 14-2-26-14 4c6-14 8-26 8-40l-10 3c-2-10 0-18 6-26C28 80 58 36 120 36z" fill={`url(#${id})`} />
        <ellipse cx="84" cy="62" rx="32" ry="11" fill="#fff" opacity=".3" transform="rotate(-24 84 62)" />
        <g fill="#ffe58a" font-family="'Fredoka Variable', sans-serif" font-weight="700" font-size="26" opacity=".9">
          <text x="48" y="196" transform="rotate(-14 48 196)">b</text><text x="176" y="190" transform="rotate(16 176 190)">p</text><text x="112" y="222">d</text>
        </g>
        {([[74, 104, 25], [130, 90, 31], [180, 112, 18]] as const).map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#fff" />
            <g class="blink"><circle class="look" cx={x} cy={y + 2} r={r * 0.56} fill={INK} /><circle cx={x - r * 0.2} cy={y - r * 0.22} r={r * 0.2} fill="#fff" /></g>
          </g>
        ))}
        {friend ? <path d="M78 144q44 12 88-4-4 44-44 46-40-2-44-42z" fill="#7a1346" /> : <path d="M78 152q12-14 22 0t22 0 22 0 22-4q-6 28-44 30-38-2-44-26z" fill="#7a1346" />}
        <path d="M92 149l8 14 8-13zM136 150l7 13 8-15z" fill="#fff" />
        <path d="M100 172q22-14 44-2-8 14-22 15-14-1-22-13z" fill="#ff7d92" />
        {friend && <g fill="#ff6f8f" opacity=".6"><ellipse cx="58" cy="138" rx="14" ry="8" /><ellipse cx="188" cy="140" rx="14" ry="8" /></g>}
      </g>
    </svg>
  );
}
