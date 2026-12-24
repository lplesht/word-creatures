import { useMemo } from 'preact/hooks';
import type { Species } from '../engine/world';

/** The painted land behind every screen. Each creature lives in a different one. */
type Plant = 'round' | 'pine' | 'palm' | 'candy' | 'rock';
type Speck = 'leaf' | 'spark' | 'bubble' | 'star' | 'firefly' | 'petal';
interface Land { sky: [string, string, string]; sun: string; far: string; mid: [string, string]; near: [string, string]; plant: Plant; leaf: [string, string]; trunk: string; speck: Speck; flower: string; night?: boolean }

const LANDS: Record<Species, Land> = {
  fluff: { sky: ['#ff9e6d', '#ffcf87', '#fff0c4'], sun: '#fff7cf', far: '#f0a56a', mid: ['#f7b04f', '#dc7f35'], near: ['#a9c24b', '#6f8f2f'], plant: 'round', leaf: ['#ffa64a', '#d4521f'], trunk: '#7a4526', speck: 'leaf', flower: '#fff1a8' },
  drake: { sky: ['#5b3a9e', '#f0628a', '#ffc57d'], sun: '#ffe9a8', far: '#8c4a9c', mid: ['#c7587e', '#8a3a72'], near: ['#6a9c57', '#33664a'], plant: 'rock', leaf: ['#b583d6', '#5f3b94'], trunk: '#5f3b94', speck: 'spark', flower: '#ffb938' },
  bubble: { sky: ['#1f8fd6', '#5fd3e8', '#c9fbef'], sun: '#ffffff', far: '#4bb9cf', mid: ['#37c3b8', '#168b99'], near: ['#ffe6a3', '#e3b05f'], plant: 'palm', leaf: ['#5fdc8a', '#148a6a'], trunk: '#b97a44', speck: 'bubble', flower: '#ff8fb8' },
  star: { sky: ['#a78bfa', '#f9a8d4', '#fff1e0'], sun: '#fffbe0', far: '#d9a6ec', mid: ['#f7b5dc', '#cf84c9'], near: ['#a5e6c0', '#5fb99a'], plant: 'candy', leaf: ['#ffd1ec', '#f07ab8'], trunk: '#fff3f8', speck: 'star', flower: '#ffffff' },
  owl: { sky: ['#191650', '#3d3a9a', '#8d78d1'], sun: '#fff6cf', far: '#37358a', mid: ['#3a4a97', '#262a69'], near: ['#3f7f7c', '#1f4c5c'], plant: 'pine', leaf: ['#4f9c97', '#1d4a60'], trunk: '#3b2a55', speck: 'firefly', flower: '#c9b6ff', night: true },
  moss: { sky: ['#4fb7f0', '#a5e3fb', '#f3fddf'], sun: '#fff7c2', far: '#8fd0b0', mid: ['#8fd36a', '#4fa650'], near: ['#6cc24a', '#368a3c'], plant: 'round', leaf: ['#8ddb5a', '#2f8a43'], trunk: '#85552f', speck: 'petal', flower: '#ff9ccb' },
};

function Tree({ plant, x, y, s, i }: { plant: Plant; x: number; y: number; s: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g class="sway" style={{ animationDelay: `${i * -0.9}s` }}>
        {plant === 'round' && <><path d="M-7 0q5-40 0-60h14q-5 20 0 60z" fill="url(#trunk)" /><g fill="url(#leaf)"><circle cx="-24" cy="-68" r="25" /><circle cx="24" cy="-70" r="24" /><circle cy="-94" r="34" /></g><ellipse cx="-12" cy="-108" rx="13" ry="7" fill="#fff" opacity=".3" /></>}
        {plant === 'pine' && <><path d="M-6 0v-24H6V0z" fill="url(#trunk)" />{[0, 1, 2].map((n) => <path key={n} d={`M0 ${-118 + n * 18}q14 34 ${28 + n * 7} ${46 + n * 4}-${28 + n * 7} 12-${56 + n * 14} 0Q-14 ${-84 + n * 18} 0 ${-118 + n * 18}z`} fill="url(#leaf)" />).reverse()}</>}
        {plant === 'palm' && <><path d="M-6 0q-4-60 12-104l9 3Q4-50 8 0z" fill="url(#trunk)" />{[-150, -105, -60, -15, 25].map((r) => <path key={r} d="M0 0q30-26 66 0-34-4-66 8z" fill="url(#leaf)" transform={`translate(10 -102) rotate(${r})`} />)}</>}
        {plant === 'candy' && <><path d="M-4 0v-70h8V0z" fill="url(#trunk)" /><circle cy="-88" r="30" fill="url(#leaf)" /><path d="M0-88a8 8 0 0 1 14 4 16 16 0 0 1-30 4 22 22 0 0 1 40-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85" /></>}
        {plant === 'rock' && <><path d="M-34 0L-16-62-2-30 14-92 38 0z" fill="url(#leaf)" /><path d="M14-92L8-40 22 0h16zM-16-62l-2 40 6 22h10z" fill="#fff" opacity=".16" /></>}
      </g>
    </g>
  );
}

const Cloud = ({ y, s, i }: { y: number; s: number; i: number }) => (
  <g class="cloud" style={{ animationDuration: `${60 + i * 26}s`, animationDelay: `${-20 - i * 31}s` }}>
    <g transform={`translate(0 ${y}) scale(${s})`} fill="#fff">
      <circle cx="30" cy="22" r="20" /><circle cx="58" cy="12" r="27" /><circle cx="90" cy="22" r="21" /><rect x="12" y="22" width="98" height="21" rx="10.5" />
    </g>
  </g>
);

export function Scene({ species }: { species: Species }) {
  const land = LANDS[species];
  const specks = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({
      left: `${(i * 37) % 100}%`,
      top: `${(i * 53) % 90}%`,
      animationDuration: `${7 + (i % 5) * 2}s`,
      animationDelay: `${-i * 1.3}s`,
      '--s': 0.6 + (i % 4) * 0.25,
    })),
    [],
  );
  const grad = (id: string, [a, b]: [string, string]) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={a} /><stop offset="1" stop-color={b} /></linearGradient>
  );
  return (
    <div class={`scene ${land.night ? 'night' : ''}`} aria-hidden="true" style={{ background: `linear-gradient(${land.sky.join(',')} 68%)` }}>
      <div class="sun" style={{ '--sun': land.sun }}><i /></div>
      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice">
        <defs>{grad('mid', land.mid)}{grad('near', land.near)}{grad('leaf', land.leaf)}{grad('trunk', [land.trunk, land.trunk])}</defs>
        {land.night && <g fill="#fff">{Array.from({ length: 34 }, (_, i) => <circle key={i} class="twinkle" style={{ animationDelay: `${-i * 0.37}s` }} cx={(i * 71) % 390} cy={(i * 47) % 430} r={1 + (i % 3) * 0.7} />)}</g>}
        <g opacity={land.night ? 0.16 : 0.88}><Cloud y={70} s={1} i={0} /><Cloud y={170} s={0.7} i={1} /><Cloud y={265} s={1.15} i={2} /></g>
        <path d="M0 470l60-66 52 50 74-104 66 88 54-52 84 92v400H0z" fill={land.far} opacity=".75" />
        <path d="M0 520q90-70 200-24t190-26v380H0z" fill="url(#mid)" />
        <Tree plant={land.plant} x={48} y={520} s={0.72} i={0} />
        <Tree plant={land.plant} x={104} y={506} s={0.5} i={1} />
        <Tree plant={land.plant} x={338} y={508} s={0.82} i={2} />
        <Tree plant={land.plant} x={280} y={514} s={0.5} i={3} />
        <path d="M0 590q110-54 215-26t175-10v300H0z" fill="url(#near)" />
        <path d="M0 590q110-54 215-26t175-10v9q-70 38-175 10T0 602z" fill="#fff" opacity=".22" />
        {[[24, 640], [366, 626], [60, 760], [336, 742], [196, 800], [120, 690], [284, 672], [20, 820], [370, 810]].map(([x, y], i) => (
          <g key={i} class="sway" style={{ animationDelay: `${-i * 0.5}s` }}>
            <path d={`M${x} ${y + 18}v-16M${x - 7} ${y + 18}q0-8-5-12M${x + 7} ${y + 18}q0-8 5-12`} stroke={land.near[1]} stroke-width="3" fill="none" stroke-linecap="round" />
            {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x} cy={y - 6} r="4.4" fill={land.flower} transform={`rotate(${a} ${x} ${y})`} />)}
            <circle cx={x} cy={y} r="3.4" fill="#ffc531" />
          </g>
        ))}
      </svg>
      {specks.map((s, i) => <i key={i} class={`speck ${land.speck}`} style={s} />)}
    </div>
  );
}
