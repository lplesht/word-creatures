import type { ComponentChildren } from 'preact';
import { fashionById } from '../engine/fashion';
import type { Species } from '../engine/world';

/**
 * The clothes, nail polish and make-up, drawn in the same 240x260 space as the creatures.
 * All creatures share one body, so one drawing fits them all.
 */
const RAINBOW = ['#ff6f91', '#ffb347', '#ffe66b', '#7ddc8b', '#6cc5ff', '#b48bff'];
const GOLD = '#ffcf4a';
const DARK_GOLD = '#d98a1c';

const Mirror = ({ children }: { children: ComponentChildren }) => (
  <>
    <g class="side l"><g class="in">{children}</g></g>
    <g class="side r" transform="matrix(-1 0 0 1 240 0)"><g class="in">{children}</g></g>
  </>
);
const heart = (s = 1) => `M0 ${9 * s}C${-16 * s} ${-3 * s} ${-7 * s} ${-13 * s} 0 ${-5 * s} ${7 * s} ${-13 * s} ${16 * s} ${-3 * s} 0 ${9 * s}z`;
const Star = ({ x, y, r = 6, fill = '#fff', shine = false }: { x: number; y: number; r?: number; fill?: string; shine?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 14})`}><path class={shine ? 'twinkle' : ''} d="M0-14l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill={fill} /></g>
);
/** A four-pointed glint. */
const Glint = ({ x, y, r = 6, wait = 0 }: { x: number; y: number; r?: number; wait?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}><path class="twinkle" style={{ animationDelay: `${-wait}s` }} d="M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10z" fill="#fff" /></g>
);
const Flower = ({ x, y, r = 8, fill }: { x: number; y: number; r?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-6.5" r="6" fill={fill} transform={`rotate(${a})`} />)}
    <circle r="4.5" fill="#ffd84a" />
  </g>
);

/** Colours used by the drawings below. Every creature on screen gets its own copy under its own id. */
export function FashionDefs({ id }: { id: string }) {
  const down = (name: string, from: string, to: string) => (
    <linearGradient id={`${id}${name}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={from} /><stop offset="1" stop-color={to} /></linearGradient>
  );
  return (
    <defs>
      {down('pink', '#ffb3d9', '#ff5fa8')}
      {down('violet', '#d7b0ff', '#8d4fe0')}
      {down('gold', '#fff0a6', '#f2a11f')}
      {down('cape', '#ff8fd0', '#8a3fd6')}
      <linearGradient id={`${id}wing`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9f4ff" /><stop offset=".5" stop-color="#ffc9ee" /><stop offset="1" stop-color="#c9b3ff" /></linearGradient>
      <linearGradient id={`${id}rain`} x1="0" y1="0" x2="1" y2="0">{RAINBOW.map((c, i) => <stop key={c} offset={i / 5} stop-color={c} />)}</linearGradient>
      <radialGradient id={`${id}pearl`} cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" /><stop offset=".6" stop-color="#fbeaf4" /><stop offset="1" stop-color="#d9b3cf" /></radialGradient>
    </defs>
  );
}

const url = (id: string, name: string) => `url(#${id}${name})`;

/** Behind the body. */
export function Back({ item, id }: { item?: string; id: string }) {
  if (item === 'cape') {
    return (
      <g>
        <path d="M86 160C62 178 40 206 30 238q12-6 22 1 12-8 24 1 14-8 28 1 16-8 32-1 14-9 28-1 12-9 24-1 10-7 22 0C200 206 178 178 154 160z" fill={url(id, 'cape')} stroke="#6d2bb5" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M72 184q-14 22-20 44M168 184q14 22 20 44" stroke="#fff" stroke-width="4" opacity=".28" fill="none" stroke-linecap="round" />
        <Star x={54} y={214} r={7} fill={GOLD} /><Star x={186} y={216} r={7} fill={GOLD} /><Star x={196} y={228} r={4} fill="#fff" /><Star x={68} y={228} r={4} fill="#fff" />
        <Glint x={62} y={198} r={8} /><Glint x={178} y={200} r={8} wait={1.1} />
      </g>
    );
  }
  if (item === 'fairywings') {
    return (
      <Mirror>
        <g class="flap">
          <path d="M94 186C66 128 24 104 4 122c-14 16 10 58 86 68z" fill={url(id, 'wing')} stroke="#fff" stroke-width="4" opacity=".93" />
          <path d="M92 190C56 184 20 198 24 220c6 18 50 10 70-24z" fill={url(id, 'wing')} stroke="#fff" stroke-width="4" opacity=".93" />
          <path d="M88 182C64 152 40 134 18 130M84 194c-20 4-36 12-46 22" stroke="#fff" stroke-width="2.5" fill="none" opacity=".85" stroke-linecap="round" />
          <circle cx="30" cy="140" r="5" fill="#ff8ac8" /><circle cx="48" cy="156" r="4" fill="#fff" /><circle cx="44" cy="210" r="4.5" fill="#a77bff" />
          <Glint x={18} y={124} r={9} /><Glint x={34} y={214} r={7} wait={0.9} />
        </g>
      </Mirror>
    );
  }
  return null;
}

/** On the body, under the arms. */
export function Outfit({ item, id }: { item?: string; id: string }) {
  if (item === 'tutu') {
    return (
      <g>
        <path d="M88 168q32 14 64 0l6 30H82z" fill={url(id, 'pink')} />
        <path d="M82 196C64 204 52 214 46 226q8 8 16 2 7 8 16 2 8 8 17 2 8 8 17 2 8 7 16 0 9 6 17-2 9 6 17-2 9 6 16-2 8 5 16-2C188 214 176 204 158 196z" fill="#ff9fd2" />
        <path d="M82 196C68 202 60 208 54 217q8 7 15 1 7 8 16 2 8 7 17 2 9 7 18 2 9 6 18 0 9 5 17-2 9 5 16-1 8 4 15-2C180 208 172 202 158 196z" fill="#ffc4e4" opacity=".95" />
        <path d="M82 196c-8 4-14 8-18 13 8 6 14 5 20 0 6 7 14 7 20 1 6 7 14 7 20 0 6 6 14 6 20 0 7 5 14 4 20-1-2-5-8-9-10-13z" fill="#ffe3f2" />
        <path d="M81 192h78v9H81z" fill="#ff4f9f" /><path d="M120 197l-16-9v18zM120 197l16-9v18z" fill="#ff4f9f" stroke="#c92a78" stroke-width="1.5" stroke-linejoin="round" /><circle cx="120" cy="197" r="5" fill={GOLD} />
        <Glint x={70} y={212} r={6} /><Glint x={146} y={214} r={6} wait={0.8} /><Glint x={108} y={220} r={5} wait={1.5} />
      </g>
    );
  }
  if (item === 'princess') {
    return (
      <g>
        <path d="M86 192C66 202 50 220 44 238q38 9 76 9t76-9c-6-18-22-36-42-46z" fill={url(id, 'violet')} stroke="#6d2bb5" stroke-width="2" />
        <path d="M108 194c-10 16-16 32-18 51q30 3 60 0c-2-19-8-35-18-51z" fill="#ffe3f4" />
        <path d="M44 238q9-12 19-3 9-11 20-2 9-11 20-2 8-9 17-9t17 9q11-9 20 2 11-9 20 2 10-9 19 3-38 9-76 9t-76-9z" fill={url(id, 'pink')} />
        <path d="M87 168q33 16 66 0l3 28q-36 10-72 0z" fill={url(id, 'violet')} />
        <path d="M108 174h24l-12 24z" fill="#ffe3f4" /><path d="M84 194q36 11 72 0" stroke={GOLD} stroke-width="5" fill="none" stroke-linecap="round" />
        <g transform="translate(120 199)"><path d={heart(0.9)} fill="#ff4f8f" stroke={GOLD} stroke-width="2.5" /></g>
        <Star x={66} y={222} r={5} fill={GOLD} /><Star x={174} y={222} r={5} fill={GOLD} /><Star x={78} y={208} r={3.5} /><Star x={162} y={208} r={3.5} />
        <Glint x={120} y={226} r={7} /><Glint x={56} y={232} r={6} wait={0.7} /><Glint x={184} y={232} r={6} wait={1.4} />
      </g>
    );
  }
  if (item === 'rainbowdress') {
    return (
      <g>
        <path d="M88 168q32 14 64 0l6 26q14 18 24 44-31 8-62 8t-62-8q10-26 24-44z" fill={RAINBOW[5]} />
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 230 - i * 8;
          const w = 59 - i * 5.3;
          return <path key={i} d={`M${120 - w} ${y}Q120 ${y + 14} ${120 + w} ${y}l${-4} -9Q120 ${y + 4} ${124 - w} ${y - 9}z`} fill={RAINBOW[4 - i]} />;
        })}
        <path d="M88 168q32 14 64 0l4 22q-36 12-72 0z" fill="#fff" /><path d="M83 190q37 12 74 0" stroke="#ff6fae" stroke-width="5" fill="none" stroke-linecap="round" />
        <Star x={120} y={184} r={7} fill={GOLD} />
        <Glint x={82} y={222} r={6} /><Glint x={156} y={218} r={6} wait={1} />
      </g>
    );
  }
  if (item === 'jacket') {
    return (
      <g>
        <path d="M92 168q28 10 56 0l8 30-3 14q-33 10-66 0l-3-14z" fill="#fff" />
        <g transform="translate(120 194)"><path d={heart(0.9)} fill="#ff5fa8" /></g>
        <path d="M84 206q36 12 72 0l8 22q-44 14-88 0z" fill={url(id, 'violet')} /><path d="M100 210l-6 21M120 212v22M140 210l6 21" stroke="#6d2bb5" stroke-width="2" opacity=".5" />
        <Mirror>
          <path d="M90 164q10 6 18 8-4 22-4 42-16 3-27-2-4-28 13-48z" fill={url(id, 'pink')} stroke="#c92a78" stroke-width="2" />
          <path d="M90 164l20 8-9 14-15-10z" fill="#ffd9ec" stroke="#c92a78" stroke-width="1.5" stroke-linejoin="round" />
          <path d="M104 190v22" stroke={GOLD} stroke-width="2.5" stroke-dasharray="3 3" />
          <Star x={92} y={201} r={6} fill={GOLD} />
        </Mirror>
      </g>
    );
  }
  return null;
}

/** Part of an arm (always drawn as the left one), so that it moves with the arm. */
export function Sleeve({ item, id }: { item?: string; id: string }) {
  if (item === 'jacket') return <g transform="rotate(20 80 192)"><path d="M67 196c-2-18 5-28 13-28s15 10 13 28q-13 5-26 0z" fill={url(id, 'pink')} stroke="#c92a78" stroke-width="1.5" /><path d="M67 193q13 6 26 0v7q-13 5-26 0z" fill="#ffd9ec" /></g>;
  if (item === 'princess') return <ellipse cx="85" cy="178" rx="15" ry="12" fill={url(id, 'pink')} stroke="#c92a78" stroke-width="1.5" transform="rotate(-20 85 178)" />;
  if (item === 'rainbowdress') return <ellipse cx="86" cy="177" rx="12" ry="9" fill="#fff" stroke="#ff9fd2" stroke-width="2" transform="rotate(-20 86 177)" />;
  return null;
}

const POLISH: Record<string, string[]> = {
  nailspink: ['#ff4f9f', '#ff4f9f', '#ff4f9f'],
  nailspurple: ['#8b3fe8', '#8b3fe8', '#8b3fe8'],
  nailsrainbow: ['#ff5f7f', '#ffcf3a', '#3fb8ff'],
  nailsglitter: ['#ffd24a', '#ff9be0', '#ffd24a'],
  nailsblue: ['#4fc8ff', '#4fc8ff', '#4fc8ff'],
  nailsgold: ['#ffe27a', '#f2a11f', '#ffe27a'],
};
const Nail = ({ x, y, turn, fill, glitter }: { x: number; y: number; turn: number; fill: string; glitter: boolean }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <ellipse rx="4.6" ry="6.4" fill={fill} stroke="#2b1640" stroke-opacity=".35" stroke-width="1.2" />
    <ellipse cx="-1.4" cy="-2" rx="1.3" ry="2.4" fill="#fff" opacity=".85" />
    {glitter && <Glint x={1} y={2} r={5} wait={(x * 7 + y) % 2} />}
  </g>
);

export function HandNails({ item }: { item?: string }) {
  const paint = item && POLISH[item];
  if (!paint) return null;
  return <>{[[65, 206, 38], [71.5, 212, 18], [80, 213, -4]].map(([x, y, turn], i) => <Nail key={i} x={x} y={y} turn={turn} fill={paint[i]} glitter={item === 'nailsglitter'} />)}</>;
}

export function FootNails({ item }: { item?: string }) {
  const paint = item && POLISH[item];
  if (!paint) return null;
  return <Mirror>{[[88, 239, 14], [98, 241.5, 0], [108, 239, -14]].map(([x, y, turn], i) => <Nail key={i} x={x} y={y} turn={turn} fill={paint[i]} glitter={false} />)}</Mirror>;
}

export function Shoes({ item, id }: { item?: string; id: string }) {
  if (item !== 'glittershoes' && item !== 'rainbowshoes') return null;
  const rainbow = item === 'rainbowshoes';
  const line = rainbow ? '#8d4fe0' : '#c92a78';
  return (
    <Mirror>
      <path d="M80 226q18-7 36 2 4 14-4 20H82q-12-1-11-10 1-8 9-12z" fill={url(id, rainbow ? 'rain' : 'pink')} stroke={line} stroke-width="2" />
      <path d="M71 243q22 5 43 0 0 7-5 8H79q-8-1-8-8z" fill="#fff" stroke={line} stroke-width="1.5" />
      {rainbow ? <Star x={94} y={231} r={7} fill="#fff" /> : <g transform="translate(94 230)"><path d={heart(0.65)} fill={GOLD} /></g>}
      <Glint x={81} y={236} r={5} /><Glint x={106} y={238} r={5} wait={0.8} />
    </Mirror>
  );
}

export function Neck({ item, id }: { item?: string; id: string }) {
  if (item === 'pearls') return <g>{[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <circle key={i} cx={120 + i * 7.6} cy={183 - i * i * 0.85} r="5" fill={url(id, 'pearl')} stroke="#c99abb" stroke-width=".8" />)}</g>;
  if (item === 'heartnecklace') {
    return (
      <g>
        <path d="M88 168q32 24 64 0" stroke={GOLD} stroke-width="4" fill="none" stroke-linecap="round" />
        <g transform="translate(120 193)"><path d={heart(1.25)} fill={url(id, 'pink')} stroke="#c92a78" stroke-width="2" /><ellipse cx="-6" cy="-5" rx="2.6" ry="1.6" fill="#fff" opacity=".9" /></g>
        <Glint x={128} y={186} r={7} />
      </g>
    );
  }
  if (item === 'gemnecklace') {
    return (
      <g>
        <path d="M88 168q32 24 64 0" stroke={GOLD} stroke-width="4" fill="none" stroke-linecap="round" />
        <path d="M108 180h24l6 8-18 18-18-18z" fill="#7fe3ff" stroke={DARK_GOLD} stroke-width="2.5" stroke-linejoin="round" /><path d="M108 180l5 8 7-8 7 8 5-8M102 188h36M113 188l7 18 7-18" stroke="#fff" stroke-width="1.5" fill="none" />
        <Glint x={128} y={182} r={9} />
      </g>
    );
  }
  return null;
}

export function Bag({ item, id }: { item?: string; id: string }) {
  if (item !== 'heartbag' && item !== 'starbag') return null;
  return (
    <g>
      <path d="M94 168Q140 182 172 204" stroke={DARK_GOLD} stroke-width="5" fill="none" /><path d="M94 168Q140 182 172 204" stroke={GOLD} stroke-width="3" fill="none" stroke-dasharray="4 3" />
      {item === 'heartbag' ? (
        <g transform="translate(174 214) rotate(-8)"><path d={heart(1.65)} fill={url(id, 'pink')} stroke="#c92a78" stroke-width="2.5" /><path d="M-11-9q4-5 8-1" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" /><circle cy="-2" r="3.5" fill={GOLD} /></g>
      ) : (
        <g transform="translate(174 216) rotate(-8)">
          <path d="M0-14l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" transform="scale(1.7)" fill={url(id, 'violet')} stroke="#5a2a9c" stroke-width="1.4" stroke-linejoin="round" />
          <circle cy="-1" r="3.5" fill={GOLD} /><Glint x={-7} y={-9} r={6} />
        </g>
      )}
    </g>
  );
}

export function HeadPiece({ item, id }: { item?: string; id: string }) {
  if (item === 'heartband') {
    return (
      <g>
        <path d="M62 72Q120 18 178 72" stroke="#c92a78" stroke-width="11" fill="none" stroke-linecap="round" /><path d="M62 72Q120 18 178 72" stroke="#ff7cbb" stroke-width="7" fill="none" stroke-linecap="round" />
        <Mirror><path d="M92 46q-8-10-4-18" stroke="#c92a78" stroke-width="3.5" fill="none" /><g transform="translate(86 20) rotate(-14)"><path d={heart(1.35)} fill={url(id, 'pink')} stroke="#c92a78" stroke-width="2.5" /><ellipse cx="-6" cy="-6" rx="3" ry="2" fill="#fff" opacity=".9" /></g></Mirror>
      </g>
    );
  }
  if (item === 'starband') {
    return (
      <g>
        <path d="M62 72Q120 18 178 72" stroke="#5a2a9c" stroke-width="11" fill="none" stroke-linecap="round" /><path d="M62 72Q120 18 178 72" stroke="#b48bff" stroke-width="7" fill="none" stroke-linecap="round" />
        <Star x={91} y={49} r={13} fill={GOLD} shine /><Star x={120} y={41} r={16} fill="#fff6a8" shine /><Star x={149} y={49} r={13} fill={GOLD} shine />
      </g>
    );
  }
  if (item === 'flowercrown') {
    return (
      <g>
        <path d="M58 76Q120 28 182 76" stroke="#4fa647" stroke-width="7" fill="none" stroke-linecap="round" />
        {[[70, 62], [98, 47], [142, 47], [170, 62]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="5" fill="#7ed06f" transform={`rotate(${i * 40 - 60} ${x} ${y})`} />)}
        <Flower x={60} y={74} r={10} fill="#ffb3dc" /><Flower x={82} y={57} r={12} fill="#b48bff" /><Flower x={109} y={47} r={13} fill="#ff6fae" /><Flower x={134} y={47} r={12} fill="#fff" /><Flower x={159} y={57} r={12} fill="#ff9fd2" /><Flower x={180} y={74} r={10} fill="#c9a4ff" />
      </g>
    );
  }
  if (item === 'tiara') {
    return (
      <g>
        <path d="M70 64Q120 40 170 64L166 40 150 48 142 22 128 38 120 8 112 38 98 22 90 48 74 40z" fill={url(id, 'gold')} stroke={DARK_GOLD} stroke-width="3" stroke-linejoin="round" />
        <path d="M73 60Q120 38 167 60" stroke="#fff6c9" stroke-width="3" fill="none" />
        <g transform="translate(120 36)"><path d={heart(0.85)} fill="#ff4f9f" stroke="#fff" stroke-width="1.5" /></g>
        {[[98, 41, '#b48bff'], [142, 41, '#b48bff'], [81, 49, '#6cd6ff'], [159, 49, '#6cd6ff']].map(([x, y, fill]) => <circle key={x} cx={x} cy={y} r="4.5" fill={fill as string} stroke="#fff" stroke-width="1.2" />)}
        <circle cx="120" cy="8" r="5" fill={url(id, 'pearl')} /><circle cx="98" cy="22" r="4" fill={url(id, 'pearl')} /><circle cx="142" cy="22" r="4" fill={url(id, 'pearl')} />
        <Glint x={132} y={26} r={8} /><Glint x={84} y={42} r={6} wait={1.2} />
      </g>
    );
  }
  return null;
}

/** Where each face keeps its features. */
export interface Features { eyeX: number; eyeY: number; mouthY: number; species: Species }

/** Under the eyes. */
export function EyeShadow({ item, f }: { item?: string; f: Features }) {
  if (item !== 'eyeshadow') return null;
  const { eyeX: x, eyeY: y } = f;
  return (
    <Mirror>
      <path d={`M${x - 21} ${y - 1}C${x - 20} ${y - 32} ${x + 18} ${y - 34} ${x + 20} ${y - 4}z`} fill="#b45cff" opacity=".9" />
      <path d={`M${x - 18} ${y - 4}C${x - 16} ${y - 25} ${x + 14} ${y - 27} ${x + 17} ${y - 6}z`} fill="#ff8fd6" />
      <path d={`M${x - 16} ${y - 7}l-10-7M${x - 13} ${y - 13}l-8-9M${x - 17} ${y}l-11-2`} stroke="#2b1640" stroke-width="4" stroke-linecap="round" />
    </Mirror>
  );
}

/** What the creature uses while it puts something on. Each tool's tip is at 0,0 and CSS moves it (see "Dressing up"). */
export function Tool({ item }: { item?: string }) {
  const slot = item && fashionById.get(item)?.slot;
  const color = (item && POLISH[item]?.[0]) ?? '#ff4f8f';
  if (slot === 'nails') {
    return <g class="tool"><g transform="rotate(24)"><path d="M-4 0q4 7 8 0l1-14h-10z" fill={color} /><path d="M-3-14h6v-12h-6z" fill="#d9c7e6" /><path d="M-7-26h14l-2-34h-10z" fill="#3b1d4a" /><path d="M-3-54h3v24h-4z" fill="#fff" opacity=".4" /></g></g>;
  }
  if (slot === 'cheeks') {
    return <g class="tool"><g transform="rotate(28)"><path d="M-15 0q15 14 30 0l-7-26h-16z" fill="#ff9cc4" /><path d="M-15 0q15 14 30 0l-2-8q-13 9-26 0z" fill="#ff4f8f" /><path d="M-9-38H9v13H-9z" fill={GOLD} stroke={DARK_GOLD} stroke-width="1.5" /><path d="M-6-38l2-44q4-6 8 0l2 44z" fill="#8d4fe0" /></g></g>;
  }
  if (slot === 'eyes') {
    return <g class="tool"><g transform="rotate(30)"><path d="M-6-2Q0 8 6-2L4-18h-8z" fill="#ff8fd6" /><path d="M-4-26h8v9h-8z" fill={GOLD} /><path d="M-3.5-26l1-48q2.5-4 5 0l1 48z" fill="#3b1d4a" /></g><Glint x={-12} y={4} r={9} /></g>;
  }
  if (slot === 'lips') {
    return <g class="tool"><g transform="rotate(-150)"><path d="M-6 0L6-7v20H-6z" fill="#ff3f93" /><path d="M-8 13H8v10H-8z" fill={GOLD} stroke={DARK_GOLD} stroke-width="1.5" /><path d="M-10 23h20v30h-20z" fill="#8d4fe0" /><path d="M-6 27h4v22h-4z" fill="#fff" opacity=".45" /></g></g>;
  }
  if (slot === 'outfit') {
    return <g class="swirl">{[[48, 200, 14], [192, 180, 12], [70, 150, 10], [176, 226, 14], [120, 236, 11], [34, 168, 9], [206, 210, 9]].map(([x, y, r], i) => <Star key={i} x={x} y={y} r={r} fill={[GOLD, '#ff8ad1', '#fff'][i % 3]} shine />)}</g>;
  }
  return null;
}

/** Over the face. */
export function MakeUp({ cheeks, lips, stickers, f, smiling }: { cheeks?: string; lips?: string; stickers?: string; f: Features; smiling: boolean }) {
  const { eyeX: x, eyeY: y, mouthY, species } = f;
  return (
    <>
      {cheeks && <g class="w-cheeks"><Mirror><g transform={`translate(${x - 14} ${y + 26}) rotate(-8)`}><path d={heart(0.95)} fill="#ff4f8f" opacity=".85" /><ellipse cx="-4.5" cy="-4.5" rx="2.4" ry="1.5" fill="#fff" opacity=".9" /></g></Mirror></g>}
      {lips && <g class="w-lips">{species === 'owl' ? (
        <g><path d="M107 124q13-13 26 0-3 14-13 22-10-8-13-22z" fill="#ff5fa8" /><path d="M112 123q5-4 10-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" /></g>
      ) : smiling ? (
        <path d={`M100 ${mouthY - 1}q20 7 40 0`} stroke="#ff3f93" stroke-width="6" fill="none" stroke-linecap="round" />
      ) : (
        <g transform={`translate(120 ${mouthY + (species === 'bubble' ? 5 : 4)}) scale(${species === 'bubble' ? 1 : 0.78})`}>
          <path d="M-15 0Q-7-9 0-4 7-9 15 0 7 11 0 11-7 11-15 0z" fill="#ff3f93" /><path d="M-13 0Q0 5 13 0" stroke="#a81558" stroke-width="2" fill="none" stroke-linecap="round" /><path d="M-6 6q5 2 9 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9" />
        </g>
      )}</g>}
      {stickers === 'starstickers' && <g class="w-stickers"><Star x={x - 26} y={y + 12} r={9} fill={GOLD} shine /><Star x={x - 30} y={y - 2} r={6.5} fill="#ff8ad1" /><Star x={266 - x} y={y + 12} r={9} fill={GOLD} shine /><Star x={270 - x} y={y - 2} r={6.5} fill="#ff8ad1" /><Star x={120} y={y - 26} r={9} fill="#8fe3ff" shine /></g>}
      {stickers === 'butterfly' && (
        <g class="w-butterfly"><g transform={`translate(${244 - x + 14} ${y - 28}) rotate(18)`}>
          <Mirror2><path d="M0 0C-8-18-26-18-24-4c1 8 14 10 24 4z" fill="#ff7cc4" stroke="#fff" stroke-width="2" /><path d="M0 1C-10 2-18 10-12 16c6 4 12-4 12-15z" fill="#a77bff" stroke="#fff" stroke-width="2" /><circle cx="-15" cy="-6" r="3" fill="#ffe66b" /></Mirror2>
          <path d="M0-8V13" stroke="#5a2a9c" stroke-width="4" stroke-linecap="round" /><path d="M0-8q-3-6-7-7M0-8q3-6 7-7" stroke="#5a2a9c" stroke-width="1.8" fill="none" stroke-linecap="round" />
        </g></g>
      )}
    </>
  );
}
const Mirror2 = ({ children }: { children: ComponentChildren }) => <><g>{children}</g><g transform="scale(-1 1)">{children}</g></>;

const CROP: Partial<Record<string, string>> = {
  tutu: '40 158 160 84', princess: '36 160 168 92', rainbowdress: '50 160 140 92', jacket: '62 156 116 86', cape: '20 150 200 100', fairywings: '-14 100 268 136',
  heartband: '46 -2 148 92', pearls: '80 158 80 36', heartbag: '146 186 58 54', glittershoes: '66 206 108 60', flowercrown: '42 24 156 66', gemnecklace: '80 160 80 52', tiara: '62 0 116 70',
  starband: '46 -2 148 92', starbag: '146 186 58 54', heartnecklace: '80 160 80 52', rainbowshoes: '66 206 108 60',
};

/** The item by itself, for the shop shelf. Polish and make-up come in little pots and tubes. */
export function FashionIcon({ item }: { item: string }) {
  const id = `f-${item}`;
  const { slot } = fashionById.get(item)!;
  const paint = POLISH[item];
  const f: Features = { eyeX: 88, eyeY: 104, mouthY: 137, species: 'fluff' };
  return (
    <svg class="fashionIcon" viewBox={CROP[item] ?? '0 0 100 100'} aria-hidden="true">
      <FashionDefs id={id} />
      <Back item={item} id={id} />
      <Outfit item={item} id={id} />
      {slot === 'outfit' && <Mirror><Sleeve item={item} id={id} /></Mirror>}
      <Neck item={item} id={id} /><Shoes item={item} id={id} /><Bag item={item} id={id} /><HeadPiece item={item} id={id} />
      {paint && (
        <g>
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">{paint.map((c, i) => <stop key={i} offset={i / 2} stop-color={c} />)}</linearGradient>
          <path d="M41 8h18l3 34H38z" fill="#3b1d4a" /><path d="M45 12h4l-1 26h-5z" fill="#fff" opacity=".35" />
          <path d="M36 42h28q14 6 14 22v20q0 10-10 10H32q-10 0-10-10V64q0-16 14-22z" fill={`url(#${id}p)`} stroke="#2b1640" stroke-width="3" /><path d="M32 62q-2 12 0 22" stroke="#fff" stroke-width="6" opacity=".75" fill="none" stroke-linecap="round" />
          {item === 'nailsglitter' && <><Glint x={56} y={62} r={10} /><Glint x={66} y={80} r={8} wait={0.8} /><Glint x={46} y={80} r={7} wait={1.4} /></>}
        </g>
      )}
      {item === 'gloss' && <g transform="rotate(18 50 50)"><rect x="37" y="42" width="26" height="50" rx="8" fill="#ff4f9f" stroke="#2b1640" stroke-width="3" /><rect x="40" y="6" width="20" height="38" rx="5" fill={url(id, 'gold')} stroke="#2b1640" stroke-width="3" /><path d="M45 52v28" stroke="#fff" stroke-width="5" opacity=".8" stroke-linecap="round" /></g>}
      {item === 'blush' && <g><circle cx="50" cy="52" r="40" fill={url(id, 'gold')} stroke="#2b1640" stroke-width="3" /><circle cx="50" cy="52" r="31" fill="#ffd9ec" /><g transform="translate(50 53)"><path d={heart(2)} fill="#ff4f8f" /></g><Glint x={36} y={34} r={8} /></g>}
      {item === 'eyeshadow' && <g><rect x="8" y="24" width="84" height="54" rx="14" fill="#6d2bb5" stroke="#2b1640" stroke-width="3" />{['#ff8fd6', '#b45cff', '#7fd8ff'].map((c, i) => <circle key={c} cx={25 + i * 25} cy="51" r="10.5" fill={c} stroke="#fff" stroke-width="2" />)}<Glint x={30} y={45} r={8} /><Glint x={78} y={46} r={8} wait={1} /></g>}
      {item === 'starstickers' && <g><Star x={36} y={40} r={26} fill={GOLD} /><Star x={72} y={34} r={16} fill="#ff8ad1" /><Star x={64} y={74} r={20} fill="#8fe3ff" /></g>}
      {item === 'butterfly' && <g transform="translate(-338 -128) scale(2.25)"><MakeUp stickers="butterfly" f={f} smiling={false} /></g>}
    </svg>
  );
}
