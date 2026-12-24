/** Particles and flying pictures, drawn above the whole app. */
type Shape = 'paper' | 'star' | 'heart' | 'dot';
interface Bit { x: number; y: number; vx: number; vy: number; r: number; spin: number; size: number; color: string; shape: Shape; life: number; fade: number; gravity: number }

const COLORS = ['#ff5d73', '#ffb627', '#ffe14d', '#3ecf8e', '#3fb8ff', '#a66bff', '#ff8ad1'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

let canvas: HTMLCanvasElement | undefined;
let bits: Bit[] = [];
let running = false;
let last = 0;

function layer() {
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'fxLayer';
    document.body.append(canvas);
  }
  const ratio = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(innerWidth * ratio) || canvas.height !== Math.round(innerHeight * ratio)) {
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function trace(ctx: CanvasRenderingContext2D, shape: Shape, s: number) {
  ctx.beginPath();
  if (shape === 'dot') ctx.arc(0, 0, s / 2, 0, 7);
  else if (shape === 'paper') ctx.roundRect(-s / 2, -s / 3.4, s, s / 1.7, 2);
  else if (shape === 'heart') {
    ctx.moveTo(0, s * 0.45);
    ctx.bezierCurveTo(-s * 0.9, -s * 0.15, -s * 0.4, -s * 0.7, 0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.4, -s * 0.7, s * 0.9, -s * 0.15, 0, s * 0.45);
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? s * 0.28 : s * 0.6;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
  }
}

function frame(now: number) {
  const ctx = layer();
  // Time-based, so it looks the same on 60 Hz and 120 Hz screens.
  const dt = Math.min((now - last) / 16.7, 3);
  last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((b) => b.life > 0 && b.y < innerHeight + 40);
  for (const b of bits) {
    b.vy += b.gravity * dt;
    b.vx *= 0.985 ** dt;
    b.vy *= 0.985 ** dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.r += b.spin * dt;
    b.life -= b.fade * dt;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.r);
    // Paper flutters: it turns its thin side to the viewer.
    if (b.shape === 'paper') ctx.scale(1, Math.cos(b.r * 2.3));
    ctx.globalAlpha = Math.max(0, Math.min(1, b.life * 2.5));
    ctx.fillStyle = b.color;
    trace(ctx, b.shape, b.size);
    ctx.fill();
    ctx.restore();
  }
  if (bits.length) requestAnimationFrame(frame);
  else running = false;
}

function start() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

const centre = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** A burst out of an element. */
export function burst(el: Element | null | undefined, { count = 36, power = 11, shapes = ['paper', 'star', 'dot'] as Shape[], colors = COLORS } = {}) {
  if (!el || calm()) return;
  const { x, y } = centre(el);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = power * (0.35 + Math.random() * 0.75);
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.45, r: a, spin: (Math.random() - 0.5) * 0.4, size: 8 + Math.random() * 11, color: pick(colors), shape: pick(shapes), life: 1, fade: 0.013 + Math.random() * 0.01, gravity: 0.32 });
  }
  start();
}

export const hearts = (el: Element | null) => burst(el, { count: 14, power: 8, shapes: ['heart'], colors: ['#ff5d8f', '#ff8ab3', '#ffb3cd'] });

/** Two cannons from the bottom corners and a shower from above. */
export function party() {
  if (calm()) return;
  for (let i = 0; i < 90; i++) {
    const left = i % 2 === 0;
    const a = (left ? -1.1 : -2.04) + (Math.random() - 0.5) * 0.7;
    const v = 15 + Math.random() * 14;
    bits.push({ x: left ? 0 : innerWidth, y: innerHeight * 0.85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: a, spin: (Math.random() - 0.5) * 0.4, size: 10 + Math.random() * 11, color: pick(COLORS), shape: pick<Shape>(['paper', 'paper', 'star']), life: 1.6, fade: 0.009, gravity: 0.3 });
  }
  for (let i = 0; i < 70; i++) {
    bits.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.7, vx: Math.random() - 0.5, vy: 2 + Math.random() * 2, r: Math.random() * 6, spin: (Math.random() - 0.5) * 0.25, size: 9 + Math.random() * 9, color: pick(COLORS), shape: 'paper', life: 2.4, fade: 0.008, gravity: 0.04 });
  }
  start();
}

/** Sends a picture in an arc from one element to another. */
export async function fly(src: string, from: Element | null, to: Element | null, { size = 54, ms = 650, spin = 360 } = {}) {
  if (!from || !to || calm()) return;
  const a = centre(from);
  const b = centre(to);
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.className = 'flying';
  img.style.width = `${size}px`;
  document.body.append(img);
  const at = (x: number, y: number, s: number, r: number) => ({ transform: `translate(${x - size / 2}px, ${y - size / 2}px) scale(${s}) rotate(${r}deg)` });
  const top = Math.min(a.y, b.y) - 50;
  await img
    .animate([at(a.x, a.y, 0.6, 0), { ...at((a.x + b.x) / 2, (top + a.y) / 2, 1.35, spin / 2), offset: 0.45 }, at(b.x, b.y, 0.45, spin)], { duration: ms, easing: 'cubic-bezier(.45,.05,.6,1)' })
    .finished.catch(() => {});
  img.remove();
}
