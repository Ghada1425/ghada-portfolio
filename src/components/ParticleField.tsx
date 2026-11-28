import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

/**
 * A field of fine points that gathers into one formation per principle, driven only by scroll
 * progress (0→1). Scrolling back undoes every formation. Canvas 2D, no assets.
 *
 * 01 curiosity — a loose open field      02 analysis — ordered columns
 * 03 creativity — an endless loop        04 execution — a closed ring
 * 05 impact — everything draws to one point and a thin vertical line (the lamp's cord)
 */
export type FieldApi = { set: (p: number) => void };

const N = 1400;
type Pt = [number, number];

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function shapes(): Pt[][] {
  const r = rng(11);
  const field: Pt[] = [];
  const cols: Pt[] = [];
  const loop: Pt[] = [];
  const ring: Pt[] = [];
  const point: Pt[] = [];
  const heights = [0.35, 0.6, 0.45, 0.85, 0.7, 1, 0.55];
  for (let i = 0; i < N; i++) {
    const u = r(), v = r(), w = r();
    // a wide, loose cloud — denser in the middle
    field.push([(u * 2 - 1) * 1.05, (v * 2 - 1) * 0.5 * (0.6 + 0.4 * Math.cos((u * 2 - 1) * 1.2))]);
    // columns of different heights rising from a baseline
    const c = i % heights.length;
    const cx = -0.78 + (c / (heights.length - 1)) * 1.56;
    cols.push([cx + (u - 0.5) * 0.12, 0.42 - v * heights[c] * 0.9]);
    // lemniscate (infinity), with a soft thickness
    const t = (i / N) * Math.PI * 2;
    const d = 1 + Math.sin(t) ** 2;
    loop.push([(Math.cos(t) / d) * 0.95 + (u - 0.5) * 0.05, ((Math.sin(t) * Math.cos(t)) / d) * 0.95 + (v - 0.5) * 0.05]);
    // a closed ring
    const a = (i / N) * Math.PI * 2;
    const rr = 0.42 + (w - 0.5) * 0.05;
    ring.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    // a single bright point with a cord rising from it
    if (i < N * 0.45) point.push([(u - 0.5) * 0.004, -0.62 + v * 0.98]);
    else point.push([Math.cos(a) * w * 0.05, 0.36 + Math.sin(a) * w * 0.05]);
  }
  return [field, cols, loop, ring, point];
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export default function ParticleField({ api, centers }: { api: Ref<FieldApi>; centers: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ p: 0, w: 0, h: 0, dpr: 1, S: shapes(), delay: new Float32Array(N), size: new Float32Array(N) });

  const draw = () => {
    const c = ref.current;
    const s = state.current;
    if (!c || !s.w) return;
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    g.clearRect(0, 0, s.w, s.h);
    // which two formations are we between?
    const cs = centers;
    let a = 0;
    while (a < cs.length - 1 && s.p > cs[a + 1]) a++;
    const b = Math.min(cs.length - 1, a + 1);
    const span = cs[b] - cs[a] || 1;
    // hold each formation around its centre, travel in between
    const raw = Math.min(1, Math.max(0, (s.p - cs[a]) / span));
    const f = Math.min(1, Math.max(0, (raw - 0.3) / 0.4));
    const A = s.S[a], B = s.S[b];
    const scale = Math.min(s.w * 0.42, s.h * 0.85);
    const ox = s.w / 2, oy = s.h / 2;
    g.fillStyle = '#e8d9c6';
    for (let i = 0; i < N; i++) {
      const k = ease(Math.min(1, Math.max(0, (f - s.delay[i] * 0.35) / 0.65)));
      const x = A[i][0] + (B[i][0] - A[i][0]) * k;
      const y = A[i][1] + (B[i][1] - A[i][1]) * k;
      const lit = a === cs.length - 1 || (b === cs.length - 1 && k > 0.6) ? 0.85 : 0.55;
      g.globalAlpha = lit * (0.45 + 0.55 * s.size[i]);
      const r = 0.6 + s.size[i] * 1.1;
      g.fillRect(ox + x * scale - r / 2, oy + y * scale - r / 2, r, r);
    }
    g.globalAlpha = 1;
  };

  useImperativeHandle(api, () => ({
    set: (p: number) => {
      state.current.p = p;
      draw();
    },
  }));

  useEffect(() => {
    const s = state.current;
    const r = rng(5);
    for (let i = 0; i < N; i++) {
      s.delay[i] = r();
      s.size[i] = r();
    }
    const fit = () => {
      const c = ref.current;
      if (!c) return;
      const b = c.getBoundingClientRect();
      s.dpr = Math.min(2, window.devicePixelRatio || 1);
      s.w = b.width;
      s.h = b.height;
      c.width = Math.round(b.width * s.dpr);
      c.height = Math.round(b.height * s.dpr);
      draw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className="pf" aria-hidden="true" />;
}
