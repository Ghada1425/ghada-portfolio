/**
 * A tiny mutable store shared by the DOM (GSAP ScrollTrigger) and the WebGL world (R3F).
 * Nothing here triggers React renders — the 3D scene reads it every frame.
 */

export const SECTIONS = [
  'opening', 'about', 'process', 'sada', 'grow', 'work', 'experience',
  'rawad', 'numbers', 'education', 'skills', 'principles', 'finale',
] as const;

export type SectionId = (typeof SECTIONS)[number];
export const idx = (id: SectionId) => SECTIONS.indexOf(id);

type Measured = { top: number; height: number };

export const world = {
  /** raw native scroll position (px) */
  scroll: 0,
  /** smoothed scroll position, advanced in the render loop */
  smooth: 0,
  vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  max: 1,
  measured: SECTIONS.map(() => ({ top: 0, height: 1 })) as Measured[],
  /** global chapter time: sectionIndex + fraction until the next section reaches the top */
  t: 0,
  /** per-section sticky progress 0..1 (top hits top → bottom hits bottom) */
  local: new Float32Array(SECTIONS.length),
  reduced: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  mobile: typeof window !== 'undefined' && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches,
  /** final computed lamp intensity 0..1 (written by the 3D lamp, read by DOM) */
  lamp: 1,
  /** progress through the final-light scene (0 → lamp arrives lit, 1 → off) */
  lampP: 0,
  /** 0..1 — how far we are inside the Albilad branded space (darkens the atmosphere) */
  bank: 0,
  pointer: { x: 0, y: 0 },
  /** true while the opening's own opaque canvas covers the whole screen: the world need not paint behind it */
  covered: false,
  /** reading direction — the product visual sits opposite the text column */
  dir: 'rtl' as 'rtl' | 'ltr',
};

export function measure() {
  world.vh = window.innerHeight;
  world.max = Math.max(1, document.documentElement.scrollHeight - world.vh);
  SECTIONS.forEach((id, i) => {
    const el = document.getElementById(id);
    if (!el) return;
    const r = el.getBoundingClientRect();
    world.measured[i] = { top: r.top + window.scrollY, height: el.offsetHeight };
  });
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Derive chapter time + sticky progress from a scroll value. */
export function deriveFrom(scroll: number) {
  const m = world.measured;
  const n = m.length;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const start = m[i].top;
    const end = i < n - 1 ? m[i + 1].top : Math.max(start + 1, world.max);
    if (scroll < end || i === n - 1) {
      t = i + clamp01((scroll - start) / Math.max(1, end - start));
      break;
    }
  }
  world.t = t;
  for (let i = 0; i < n; i++) {
    const span = Math.max(1, m[i].height - world.vh);
    world.local[i] = clamp01((scroll - m[i].top) / span);
  }
}

export const L = (id: SectionId) => world.local[idx(id)];

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __world: typeof world }).__world = world;
