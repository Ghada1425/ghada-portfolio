import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { PointRenderer, rng, tube, torus, sphere, box, disc, scatter, fit, type Cloud, type V3 } from './PointCloud';

/**
 * PRINCIPLES — thousands of soft points that assemble into one clear 3D figure per principle and
 * then morph into the next, driven by a single scroll value p (0→1). Five equal chapters; in each:
 *   0.00–0.45  points travel from the previous figure (or a loose cloud) into this one
 *   0.45–0.95  the figure is complete and holds — the principle's text shows only in this window
 * Rendering is a pure function of p (plus a very slow idle turn), so it reverses exactly.
 *
 *   01 Curiosity  — a question mark
 *   02 Analysis   — a magnifying glass
 *   03 Creativity — an endless knot
 *   04 Execution  — a staircase, built step by step
 *   05 Impact     — a sphere sending out rings
 */
export type FieldApi = { set: (p: number) => void };
export const PRINCIPLE_COUNT = 5;

export function phase(p: number) {
  const x = Math.min(PRINCIPLE_COUNT - 1e-6, Math.max(0, p) * PRINCIPLE_COUNT);
  const seg = Math.floor(x);
  return { seg, local: x - seg };
}

function formations(n: number): { start: Cloud; figs: Cloud[] } {
  const r = rng(17);
  const k = (f: number) => Math.round(n * f);

  // 01 — question mark: a hook, a stem, and a dot
  const hook: V3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * 1.05 - (i / 40) * Math.PI * 1.45;
    hook.push([Math.cos(a) * 0.42, 0.42 + Math.sin(a) * 0.42, 0]);
  }
  const last = hook[hook.length - 1];
  const q = [...hook, [last[0] * 0.4, 0.02, 0], [0, -0.12, 0], [0, -0.3, 0]] as V3[];
  const curiosity = [...tube(q, 0.085, k(0.86), r), ...sphere(0.11, k(0.14), r, [0, -0.62, 0])];

  // 02 — magnifying glass: rim, a faint lens, a handle
  const analysis = [
    ...torus(0.5, 0.07, k(0.58), r, [-0.18, 0.2, 0], 'z'),
    ...disc(0.43, k(0.12), r, [-0.18, 0.2, 0]),
    ...tube([[0.2, -0.18, 0], [0.72, -0.7, 0]], 0.09, k(0.3), r),
  ];

  // 03 — an endless (2,3) torus knot
  const knot: V3[] = [];
  for (let i = 0; i <= 240; i++) {
    const t = (i / 240) * Math.PI * 2;
    const rr = 0.52 + 0.22 * Math.cos(3 * t);
    knot.push([rr * Math.cos(2 * t), rr * Math.sin(2 * t), 0.24 * Math.sin(3 * t)]);
  }
  const creativity = tube(knot, 0.075, n, r);

  // 04 — a staircase of five blocks rising left to right
  const steps: Cloud = [];
  const per = Math.floor(n / 15);
  for (let s = 0; s < 5; s++) {
    const x0 = -0.85 + s * 0.34;
    const h = 0.28 + s * 0.28;
    const share = per * (s + 1);
    steps.push(...box([x0, -0.7, -0.16], [x0 + 0.3, -0.7 + h, 0.16], share, r));
  }
  const execution = steps;

  // 05 — impact: a sphere sending out three flat rings
  const impact = [
    ...sphere(0.26, k(0.34), r),
    ...torus(0.5, 0.025, k(0.18), r, [0, 0, 0], 'y'),
    ...torus(0.78, 0.025, k(0.22), r, [0, 0, 0], 'y'),
    ...torus(1.05, 0.025, k(0.26), r, [0, 0, 0], 'y'),
  ];

  return {
    start: fit(scatter(n, r, 1.6, 1, 1), n, r),
    figs: [curiosity, analysis, creativity, execution, impact].map((c) => fit(c, n, r)),
  };
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function ParticleField({ api }: { api: Ref<FieldApi>; centers?: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<{ p: number; R: PointRenderer | null; data: ReturnType<typeof formations> | null; idle: number }>({ p: 0, R: null, data: null, idle: 0 });

  const draw = () => {
    const s = state.current;
    if (!s.R || !s.data) return;
    const { seg, local } = phase(s.p);
    const from = seg === 0 ? s.data.start : s.data.figs[seg - 1];
    const to = s.data.figs[seg];
    const k = smooth(0, 0.45, local);
    const mobile = s.R.w < 640;
    // a gentle scroll-driven turn so each figure reads as 3D, plus a very slow idle drift
    const yaw = -0.4 + local * 0.8 + Math.sin(s.idle) * 0.22;
    const pitch = seg === 4 ? 0.42 : seg === 3 ? 0.22 : 0.12;
    const scale = Math.min(s.R.w * (mobile ? 0.42 : 0.3), s.R.h * 0.46);
    s.R.draw(from, to, k, { yaw, pitch, scale, alpha: seg === 0 && local < 0.05 ? local / 0.05 : 1 });
  };

  useImperativeHandle(api, () => ({
    set: (p: number) => {
      state.current.p = p;
      draw();
    },
  }));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const mobile = window.innerWidth < 640;
    const n = mobile ? 1500 : 2800;
    const s = state.current;
    s.R = new PointRenderer(c, n, 5);
    s.data = formations(n);
    const fitSize = () => {
      s.R?.resize();
      draw();
    };
    fitSize();
    const ro = new ResizeObserver(fitSize);
    ro.observe(c);
    // slow idle rotation only while the canvas is on screen
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, visible = false, last = performance.now();
    const loop = (now: number) => {
      s.idle += Math.min(0.05, (now - last) / 1000) * 0.45;
      last = now;
      draw();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduced;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(c);
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className="pf" aria-hidden="true" />;
}
