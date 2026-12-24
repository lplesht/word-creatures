import type { Species } from '../engine/world';

const COLORS: Record<Species, [string, string]> = {
  fluff: ['#ff8fc4', '#ffd1e6'],
  drake: ['#4cc38a', '#c4f0da'],
  bubble: ['#5aa9ff', '#cfe6ff'],
};

/** Original artwork. Stage 0 is the egg, 4 is fully grown. */
export function Creature({ species, stage, size = 200 }: { species: Species; stage: number; size?: number }) {
  const [main, light] = COLORS[species];
  const ink = '#2d2150';
  if (stage === 0) {
    return (
      <svg class="creature egg" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
        <path d="M100 25C60 25 40 90 40 125c0 35 27 55 60 55s60-20 60-55c0-35-20-100-60-100z" fill={light} stroke={main} stroke-width="6" />
        <circle cx="75" cy="90" r="13" fill={main} />
        <circle cx="125" cy="120" r="17" fill={main} />
        <circle cx="90" cy="145" r="9" fill={main} />
      </svg>
    );
  }
  const scale = 0.62 + stage * 0.095;
  return (
    <svg class="creature" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <g transform={`translate(100 185) scale(${scale}) translate(-100 -185)`}>
        {stage >= 3 && (
          <g fill={light} stroke={main} stroke-width="5">
            <path d="M45 115Q0 70 8 130q10 25 42 20z" />
            <path d="M155 115q45-45 37 15-10 25-42 20z" />
          </g>
        )}
        {species === 'fluff' && (
          <g fill={main}>
            <ellipse cx="62" cy="55" rx="18" ry={stage >= 2 ? 40 : 24} transform="rotate(-20 62 55)" />
            <ellipse cx="138" cy="55" rx="18" ry={stage >= 2 ? 40 : 24} transform="rotate(20 138 55)" />
          </g>
        )}
        {species === 'drake' && (
          <g fill="#ffc94d">
            <path d={stage >= 2 ? 'M55 75L48 25l35 35z' : 'M60 75L58 50l22 15z'} />
            <path d={stage >= 2 ? 'M145 75l7-50-35 35z' : 'M140 75l2-25-22 15z'} />
          </g>
        )}
        {species === 'bubble' && (
          <g stroke={main} stroke-width="7" fill="#ffc94d">
            <path d="M75 65Q65 35 50 32M125 65q10-30 25-33" fill="none" />
            <circle cx="50" cy="32" r={stage >= 2 ? 12 : 8} stroke="none" />
            <circle cx="150" cy="32" r={stage >= 2 ? 12 : 8} stroke="none" />
          </g>
        )}
        <ellipse cx="100" cy="125" rx="68" ry="60" fill={main} />
        <ellipse cx="100" cy="145" rx="42" ry="34" fill={light} />
        <g fill="#fff">
          <circle cx="76" cy="105" r="17" />
          <circle cx="124" cy="105" r="17" />
        </g>
        <g fill={ink}>
          <circle cx="79" cy="108" r="9" />
          <circle cx="121" cy="108" r="9" />
        </g>
        <path d="M82 132q18 18 36 0" stroke={ink} stroke-width="5" fill="none" stroke-linecap="round" />
        <g fill={main}>
          <ellipse cx="72" cy="182" rx="20" ry="9" />
          <ellipse cx="128" cy="182" rx="20" ry="9" />
        </g>
        {stage >= 4 && <path d="M70 68l-4-36 19 17 15-27 15 27 19-17-4 36z" fill="#ffd23f" stroke="#e0a800" stroke-width="4" />}
      </g>
    </svg>
  );
}

/** The friendly mix-up monster of the weekly challenge. */
export function Monster({ size = 150 }: { size?: number }) {
  return (
    <svg class="creature" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <path d="M25 170C10 90 50 30 100 30s90 60 75 140l-22-14-18 20-18-20-17 20-18-20-18 20-18-20z" fill="#8e6bd8" />
      <g fill="#fff">
        <circle cx="68" cy="90" r="18" />
        <circle cx="115" cy="78" r="24" />
        <circle cx="148" cy="108" r="12" />
      </g>
      <g fill="#2d2150">
        <circle cx="73" cy="94" r="8" />
        <circle cx="108" cy="82" r="10" />
        <circle cx="150" cy="106" r="5" />
      </g>
      <path d="M70 130q30 25 62-4" stroke="#2d2150" stroke-width="6" fill="none" stroke-linecap="round" />
      <path d="M92 141l8 12 6-13z" fill="#fff" />
    </svg>
  );
}
