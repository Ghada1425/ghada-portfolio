import { useEffect, useRef } from 'react';
import { world } from '../world/store';

/**
 * A LIVING INTELLIGENCE SYSTEM — the atmosphere behind the name.
 *
 * One set of nodes, always the same ones. On their own they drift, look for neighbours, connect and let go.
 * Scroll (drive.p 0→1) makes them reorganise into what the work is made of:
 *   free connections → data visualisation → AI neural architecture → digital systems and workflows
 * Every form completes and rests before the next begins, and keeps quietly working while it rests: the bars
 * breathe, signals cross the layers, packets travel the workflow. Links and planes near the name stay faint.
 */
export type MindDrive = { p: number };

type V3 = [number, number, number];
type Form = {
  pos: V3[];
  links: [number, number, number][]; // a, b, weight
  faces: number[][];
  flows: number[][]; // chains of nodes a signal can travel
  wob: (number[] | undefined)[]; // [x, y, z, phase, speed] — how a node keeps moving inside its form
};

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** drive.p → which form we are in (0…3); flat stretches are the pauses */
const KEYS: [number, number][] = [[0, 0], [0.07, 0], [0.25, 1], [0.38, 1], [0.55, 2], [0.68, 2], [0.85, 3], [1, 3]];
function stageAt(p: number) {
  for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i][0]) {
    const [a, va] = KEYS[i - 1], [b, vb] = KEYS[i];
    return va + (vb - va) * clamp((p - a) / (b - a || 1));
  }
  return 3;
}

/* ------------------------------------------------------------------ */
/* the four forms                                                      */
/* ------------------------------------------------------------------ */
function build(mobile: boolean) {
  const r = rng(53);
  const N = mobile ? 84 : 124;
  const empty = (): Form => ({ pos: [], links: [], faces: [], flows: [], wob: [] });
  const add = (f: Form, p: V3, w?: number[]) => {
    f.pos.push(p);
    f.wob[f.pos.length - 1] = w;
    return f.pos.length - 1;
  };
  const prism = (f: Form, c: V3, w: number, h: number, d: number, topW?: number[]) => {
    const id = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]].map(([x, y, z]) => add(f, [c[0] + x * w, c[1] + y * h, c[2] + z * d], y > 0 ? topW : undefined));
    const [a, b, c1, d1, e, g, h1, i] = id;
    [[a, b], [b, c1], [c1, d1], [d1, a], [e, g], [g, h1], [h1, i], [i, e], [a, e], [b, g], [c1, h1], [d1, i]].forEach(([x, y], k) => f.links.push([x, y, k < 4 ? 1 : 0.55]));
    f.faces.push([a, b, c1, d1], [d1, c1, h1, i], [b, g, h1, c1]);
    return id;
  };

  // 0 — free: an even, loose spread through a wide shallow space, leaving air where the name is
  const free = empty();
  const X = mobile ? 1.02 : 1.95, Y = mobile ? 2.05 : 1.08, Z = mobile ? 0.7 : 0.95;
  const nameY = mobile ? 0.34 : 0.4, nameW = mobile ? 0.8 : 0.82, nameH = mobile ? 0.42 : 0.34;
  while (free.pos.length < N) {
    let best: V3 = [0, 0, 0], bd = -1;
    for (let t = 0; t < 14; t++) {
      const c: V3 = [(r() * 2 - 1) * X, (r() * 2 - 1) * Y, (r() * 2 - 1) * Z];
      if (Math.hypot(c[0] / nameW, (c[1] - nameY) / nameH) < 1) continue;
      let d = 9;
      for (const q of free.pos) d = Math.min(d, Math.hypot(c[0] - q[0], c[1] - q[1], (c[2] - q[2]) * 0.8));
      if (d > bd) { bd = d; best = c; }
    }
    if (bd > 0) add(free, best, [0.14 + r() * 0.1, 0.11 + r() * 0.1, 0.14, r() * 6.28, 0.08 + r() * 0.1]);
  }

  // 1 — data visualisation: columns, an axis, a trend, and its scattered observations
  const data = empty();
  {
    const bars = mobile ? 6 : 8, half = mobile ? 0.84 : 1.6, base = mobile ? -1.62 : -0.84;
    const hgt = (u: number) => (mobile ? 0.24 + 0.98 * u ** 2.1 + 0.1 * Math.sin(u * 14) : 0.28 + 1.3 * u ** 2.7 + 0.1 * Math.sin(u * 17));
    for (let i = 0; i < bars; i++) {
      const u = i / (bars - 1), h = hgt(u);
      prism(data, [-half + u * half * 2, base + h / 2, 0], (half / bars) * 0.6, h / 2, 0.13, [0, 0.035 + 0.035 * u, 0, i * 1.3, 0.5]);
    }
    const tn = mobile ? 14 : 20, trend: number[] = [];
    for (let i = 0; i < tn; i++) {
      const u = i / (tn - 1);
      trend.push(add(data, [-half * 1.04 + u * half * 2.08, base + hgt(u) + (mobile ? 0.2 : 0.2), 0.24], [0, 0.03, 0, u * 8, 0.5]));
      if (i) data.links.push([trend[i - 1], trend[i], 1.25]);
    }
    data.flows.push(trend);
    const ax: number[] = [], bn = mobile ? 6 : 10, vn = mobile ? 4 : 6;
    for (let i = 0; i < vn; i++) ax.push(add(data, [-half * 1.14, base + ((vn - i) / vn) * (mobile ? 1.3 : 1.45), 0.13]));
    for (let i = 0; i < bn; i++) ax.push(add(data, [-half * 1.14 + (i / (bn - 1)) * half * 2.28, base - 0.015, 0.13]));
    ax.forEach((a, i) => i && data.links.push([ax[i - 1], a, 0.7]));
    while (data.pos.length < N) {
      const u = r();
      add(data, [-half + u * half * 2, base + hgt(u) + 0.2 + (r() - 0.35) * 0.42, -0.35 - r() * 0.5], [0.02, 0.05, 0.02, r() * 6, 0.4]);
    }
  }

  // 2 — neural architecture: planes of neurons, each feeding the next
  const ai = empty();
  {
    const shape = mobile ? [[5, 4], [5, 4], [6, 4], [4, 4]] : [[5, 3], [7, 3], [8, 3], [8, 3], [6, 3], [4, 3]];
    const half = mobile ? 0.92 : 1.86, cy = mobile ? -1.02 : -0.04, dy = mobile ? 0.23 : 0.225, dz = mobile ? 0.17 : 0.25;
    const ids = shape.map(([rows, cols], l) => {
      const x = -half + (l / (shape.length - 1)) * half * 2 + (mobile ? 0 : 0.26);
      const plane: number[][] = [];
      for (let y = 0; y < rows; y++) plane.push(Array.from({ length: cols }, (_, z) => add(ai, [x, cy + (y - (rows - 1) / 2) * dy, (z - (cols - 1) / 2) * dz], [0.012, 0.012, 0.012, r() * 6, 0.5])));
      plane.forEach((row, y) => row.forEach((a, z) => {
        if (z) ai.links.push([row[z - 1], a, 0.42]);
        if (y) ai.links.push([plane[y - 1][z], a, 0.42]);
      }));
      ai.faces.push([plane[0][0], plane[0][cols - 1], plane[rows - 1][cols - 1], plane[rows - 1][0]]);
      return plane;
    });
    for (let l = 0; l < ids.length - 1; l++) {
      const A = ids[l], B = ids[l + 1];
      A.forEach((row, y) => row.forEach((a, z) => {
        const ty = (y / Math.max(1, A.length - 1)) * (B.length - 1);
        [Math.floor(ty), Math.min(B.length - 1, Math.ceil(ty + 0.01)), Math.round(clamp(ty / (B.length - 1) + (z % 2 ? 0.3 : -0.3)) * (B.length - 1))].forEach((j, k) => {
          if (k === 1 && (y + z) % 2) return; // fewer threads, so the layers stay readable
          if (k === 2 && z !== 1) return;
          ai.links.push([a, B[j][(z + (k === 2 ? 1 : 0)) % B[j].length], k === 2 ? 0.34 : 0.58]);
        });
      }));
    }
    // a signal keeps roughly to its own height as it crosses the layers
    for (let i = 0; i < 12; i++) {
      let u = (i + 0.5) / 12;
      ai.flows.push(ids.map((pl, l) => {
        u = clamp(u + (r() - 0.5) * 0.16);
        return pl[Math.round(u * (pl.length - 1))][(i + (l >> 1)) % shape[0][1]];
      }));
    }
  }

  // 3 — systems and workflows: modules joined by routed connections, with one decision in the middle
  const sys = empty();
  {
    const mods: [number, number, number, number, boolean?][] = mobile
      ? [[-0.5, -0.42, 0.3, 0.15], [0.5, -0.42, 0.3, 0.15], [0, -1.0, 0.24, 0.2, true], [-0.5, -1.6, 0.3, 0.15], [0.5, -1.6, 0.3, 0.15]]
      : [[-1.58, 0.62, 0.25, 0.15], [-1.58, -0.12, 0.25, 0.15], [-0.86, -0.56, 0.27, 0.16], [0, -0.56, 0.2, 0.22, true], [0.86, -0.56, 0.27, 0.16], [1.58, -0.12, 0.25, 0.15], [1.58, 0.62, 0.25, 0.15], [0, -1.0, 0.3, 0.1]];
    const z = (i: number) => (i % 2 ? -0.16 : 0.14);
    mods.forEach(([x, y, w, h, gate], i) => {
      const wb = [0, 0.014, 0.03, i * 1.1, 0.42];
      if (gate) {
        // the decision: a diamond with depth
        const f = [[0, h], [w, 0], [0, -h], [-w, 0]].map(([a, b]) => add(sys, [x + a, y + b, z(i) + 0.05], wb));
        const k = [[0, h], [w, 0], [0, -h], [-w, 0]].map(([a, b]) => add(sys, [x + a, y + b, z(i) - 0.05], wb));
        f.forEach((a, j) => sys.links.push([a, f[(j + 1) % 4], 1.1], [k[j], k[(j + 1) % 4], 0.5], [a, k[j], 0.5]));
        sys.faces.push(f);
      } else {
        const b = prism(sys, [x, y, z(i)], w, h, 0.05);
        b.forEach((q) => (sys.wob[q] = wb));
        // two quiet lines of content
        [0.35, -0.2].forEach((ly, j) => {
          const a = add(sys, [x - w * 0.66, y + h * ly, z(i) + 0.06], wb), c = add(sys, [x + w * (j ? 0.1 : 0.55), y + h * ly, z(i) + 0.06], wb);
          sys.links.push([a, c, 0.75]);
        });
      }
    });
    type Route = [number, number][];
    const routes: Route[] = mobile
      ? [[[-0.5, -0.57], [-0.5, -0.71], [0, -0.71], [0, -0.8]], [[0.5, -0.57], [0.5, -0.71], [0, -0.71], [0, -0.8]], [[-0.24, -1.0], [-0.5, -1.0], [-0.5, -1.45]], [[0.24, -1.0], [0.5, -1.0], [0.5, -1.45]]]
      : [[[-1.58, 0.47], [-1.58, 0.03]], [[-1.58, -0.27], [-1.58, -0.56], [-1.13, -0.56]], [[-0.59, -0.56], [-0.2, -0.56]], [[0.2, -0.56], [0.59, -0.56]], [[1.13, -0.56], [1.58, -0.56], [1.58, -0.27]], [[1.58, 0.03], [1.58, 0.47]], [[0, -0.78], [0, -0.9]], [[-0.3, -1], [-0.86, -1], [-0.86, -0.72]]];
    const left = N - sys.pos.length, len = (q: Route) => q.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0);
    const all = routes.reduce((s, q) => s + len(q), 0);
    routes.forEach((q, qi) => {
      const L = len(q), n = qi === routes.length - 1 ? N - sys.pos.length : Math.max(2, Math.round((left * L) / all));
      const chain: number[] = [];
      for (let i = 0; i < n; i++) {
        let d = (i / Math.max(1, n - 1)) * L, s = 0;
        while (s < q.length - 2 && d > Math.hypot(q[s + 1][0] - q[s][0], q[s + 1][1] - q[s][1])) { d -= Math.hypot(q[s + 1][0] - q[s][0], q[s + 1][1] - q[s][1]); s++; }
        const l = Math.hypot(q[s + 1][0] - q[s][0], q[s + 1][1] - q[s][1]) || 1, t = Math.min(1, d / l);
        chain.push(add(sys, [q[s][0] + (q[s + 1][0] - q[s][0]) * t, q[s][1] + (q[s + 1][1] - q[s][1]) * t, 0.02]));
        if (i) sys.links.push([chain[i - 1], chain[i], 1]);
      }
      sys.flows.push(chain);
    });
  }

  // give every node a stable place in each form (ordered across the screen), so the same nodes do the travelling
  const forms = [free, data, ai, sys].map((f) => {
    while (f.pos.length < N) { const s = f.pos[f.pos.length % 7]; add(f, [s[0], s[1], s[2]]); }
    const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => f.pos[a][0] - f.pos[b][0] + (f.pos[a][1] - f.pos[b][1]) * 0.18);
    const at = new Int32Array(f.pos.length).fill(-1);
    order.forEach((from, to) => (at[from] = to));
    const keep = (xs: number[]) => xs.every((x) => at[x] >= 0);
    return {
      pos: order.map((i) => f.pos[i]),
      wob: order.map((i) => f.wob[i] ?? [0.006, 0.006, 0.006, i, 0.4]),
      links: f.links.filter((l) => keep([l[0], l[1]])).map((l) => [at[l[0]], at[l[1]], l[2]] as [number, number, number]),
      faces: f.faces.filter(keep).map((x) => x.map((i) => at[i])),
      flows: f.flows.filter(keep).map((x) => x.map((i) => at[i])),
    };
  });
  return { N, forms, rank: Array.from({ length: N }, () => r()), reach: mobile ? 0.6 : 0.56 };
}

/** how the camera sees each form: yaw, pitch */
const VIEW = [[0, 0.06], [-0.3, 0.16], [-0.66, 0.17], [-0.22, 0.2]];
/** neurons read as points, so they grow a little in the neural form */
const DOT = [1, 0.85, 1.75, 0.95];
const BUCKETS = 8;

export default function MindField({ drive }: { drive: MindDrive }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mobile = window.innerWidth < 700;
    let D = build(mobile);
    let w = 0, h = 0, dpr = 1;
    const alloc = () => ({ X: new Float32Array(D.N), Y: new Float32Array(D.N), V: new Float32Array(D.N), Z: new Float32Array(D.N), P: new Float32Array(D.N * 3) });
    let B = alloc();

    const fitSize = () => {
      const b = canvas.getBoundingClientRect();
      const m = window.innerWidth < 700;
      if (m !== mobile) {
        mobile = m;
        D = build(mobile);
        B = alloc();
      }
      dpr = Math.min(mobile ? 1.75 : 1.75, window.devicePixelRatio || 1);
      w = b.width;
      h = b.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    fitSize();
    const ro = new ResizeObserver(() => {
      fitSize();
      if (reduced) draw(9);
    });
    ro.observe(canvas);

    function draw(time: number) {
      if (!g || !w) return;
      const { X, Y, V, Z, P } = B;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const v = stageAt(clamp(drive.p));
      const ia = Math.min(2, Math.floor(v)), k = clamp(v - ia);
      const A = D.forms[ia], C = D.forms[ia + 1];
      const born = smooth(0.2, 2.4, time), wired = smooth(0.9, 4, time);
      const mv = ease(k);
      const yaw = VIEW[ia][0] + (VIEW[ia + 1][0] - VIEW[ia][0]) * mv + Math.sin(time * 0.11) * (0.09 - 0.03 * Math.min(1, v)) + (v - Math.round(v)) * 0.12 + (mobile ? 0 : world.pointer.x * 0.05);
      const pitch = VIEW[ia][1] + (VIEW[ia + 1][1] - VIEW[ia][1]) * mv + Math.sin(time * 0.083) * 0.03 + (mobile ? 0 : world.pointer.y * 0.03);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const S = mobile ? Math.min(w / 2.2, h / 4.2) : Math.min(w / 4.35, h / 2.35);
      const ox = w / 2, oy = h / 2;
      const nx = mobile ? w * 0.44 : Math.min(w * 0.215, 330), ny = h * (mobile ? 0.1 : 0.125), ncy = h * (mobile ? 0.43 : 0.36), band = h * (mobile ? 0.6 : 0.665);

      for (let i = 0; i < D.N; i++) {
        // nodes leave one after another, sweeping across the screen
        const t = ease(clamp((k - 0.1 - (i / D.N) * 0.18 - D.rank[i] * 0.12) / 0.46));
        const a = A.pos[i], c = C.pos[i], wa = A.wob[i], wc = C.wob[i];
        const sa = Math.sin(time * wa[4] + wa[3]), ca = Math.cos(time * wa[4] * 0.83 + wa[3] * 1.4);
        const sc = Math.sin(time * wc[4] + wc[3]), cc = Math.cos(time * wc[4] * 0.83 + wc[3] * 1.4);
        const arc = Math.sin(t * Math.PI) * (0.1 + D.rank[i] * 0.22);
        const x = (a[0] + sa * wa[0]) * (1 - t) + (c[0] + sc * wc[0]) * t;
        const y = (a[1] + (wa[0] ? ca : sa) * wa[1]) * (1 - t) + (c[1] + (wc[0] ? cc : sc) * wc[1]) * t + arc * 0.4;
        const z = (a[2] + ca * wa[2]) * (1 - t) + (c[2] + cc * wc[2]) * t + arc;
        P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const s = 4.4 / (4.4 - z2);
        X[i] = ox + x1 * S * s;
        Y[i] = oy - y1 * S * s;
        Z[i] = s;
        const quiet = 0.1 + 0.9 * smooth(0.8, 1.5, Math.hypot((X[i] - ox) / nx, (Y[i] - ncy) / ny));
        const line = 0.5 + 0.5 * smooth(0.3, 1.1, Math.abs(Y[i] - band) / (h * 0.06));
        V[i] = smooth(D.rank[i] * 0.6, D.rank[i] * 0.6 + 0.4, born) * quiet * line * (0.42 + 0.58 * clamp((z2 + 1) / 1.9));
      }

      const cool: number[][] = Array.from({ length: BUCKETS }, () => []);
      const push = (a: number, b: number, s: number) => {
        if (s > 0.025) cool[Math.min(BUCKETS - 1, Math.floor(s * BUCKETS))].push(X[a], Y[a], X[b], Y[b]);
      };

      // free links: they exist only between neighbours, so they form and dissolve as nodes wander —
      // fully in the free state, and lightly while the nodes are travelling between two forms
      const loose = (ia === 0 ? 1 - smooth(0.1, 0.5, k) : 0) + 0.2 * Math.sin(clamp(k) * Math.PI);
      if (loose > 0.02) {
        const R = D.reach;
        for (let i = 0; i < D.N; i++) for (let j = i + 1; j < D.N; j++) {
          const dx = P[i * 3] - P[j * 3];
          if (dx > R || dx < -R) continue;
          const dy = P[i * 3 + 1] - P[j * 3 + 1];
          if (dy > R || dy < -R) continue;
          const d = Math.hypot(dx, dy, (P[i * 3 + 2] - P[j * 3 + 2]) * 0.9);
          if (d < R) push(i, j, (1 - smooth(R * 0.5, R, d)) * Math.min(V[i], V[j]) * loose * wired * (ia === 0 && k < 0.1 ? 1.15 : 0.8));
        }
      }
      // structural links: the old form lets go first, the new one is drawn last
      const form = (f: typeof A, amount: number, grow: number) => {
        if (amount < 0.01) return;
        for (const [a, b, wt] of f.links) {
          const s = Math.min(V[a], V[b]) * wt * amount * wired * 0.8;
          if (s < 0.025) continue;
          const e = grow >= 1 ? 1 : ease(clamp(grow * 1.5 - ((a / D.N) * 0.5)));
          if (e > 0) cool[Math.min(BUCKETS - 1, Math.floor(s * BUCKETS))].push(X[a], Y[a], X[a] + (X[b] - X[a]) * e, Y[a] + (Y[b] - Y[a]) * e);
        }
        const solid = amount * smooth(0.55, 1, grow) * wired;
        g.fillStyle = '#d7bb98';
        for (const face of f.faces) {
          let m = 0;
          for (const q of face) m += V[q] / face.length;
          g.globalAlpha = solid * m * 0.085;
          if (g.globalAlpha < 0.004) continue;
          g.beginPath();
          face.forEach((q, i) => (i ? g.lineTo(X[q], Y[q]) : g.moveTo(X[q], Y[q])));
          g.fill();
        }
      };
      const outA = ia === 0 ? 0 : 1 - smooth(0.02, 0.22, k), inC = smooth(0.7, 0.8, k), growC = smooth(0.7, 1, k);
      form(A, outA, 1);
      form(C, inC, growC);

      g.strokeStyle = '#e6d5c0';
      g.lineWidth = 0.75;
      cool.forEach((l, i) => {
        if (!l.length) return;
        g.globalAlpha = ((i + 0.8) / BUCKETS) * 0.5;
        g.beginPath();
        for (let e = 0; e < l.length; e += 4) {
          g.moveTo(l[e], l[e + 1]);
          g.lineTo(l[e + 2], l[e + 3]);
        }
        g.stroke();
      });

      // searching: a few nodes reach out further than usual — some find a partner, some draw back
      const seek = loose * wired;
      if (seek > 0.05) {
        g.strokeStyle = '#d7bb98';
        g.lineWidth = 0.95;
        for (let q = 0; q < (mobile ? 2 : 4); q++) {
          const T = 6.4, ph = time / T + q * 0.37, n = Math.floor(ph), u = ph - n;
          const a = (n * 47 + q * 61 + 13) % D.N;
          // the best partner just beyond everyday reach
          let b = -1, bd = 9;
          for (let j = 0; j < D.N; j++) {
            const d = Math.hypot(P[a * 3] - P[j * 3], P[a * 3 + 1] - P[j * 3 + 1], P[a * 3 + 2] - P[j * 3 + 2]);
            if (d > D.reach * 1.05 && d < bd && (j + n + q) % 3 === 0) { bd = d; b = j; }
          }
          if (b < 0) continue;
          const found = (n + q) % 3 !== 0;
          const reach = ease(smooth(0.05, 0.42, u)) * (found ? 1 : 0.62 * (1 - smooth(0.45, 0.8, u)));
          g.globalAlpha = Math.min(V[a], V[b]) * seek * 0.7 * smooth(0, 0.08, u) * (1 - smooth(found ? 0.72 : 0.6, 1, u));
          g.beginPath();
          g.moveTo(X[a], Y[a]);
          g.lineTo(X[a] + (X[b] - X[a]) * reach, Y[a] + (Y[b] - Y[a]) * reach);
          g.stroke();
        }
      }

      // signals moving through a completed form
      const signals = (f: typeof A, amount: number, count: number, speed: number) => {
        if (amount < 0.05 || !f.flows.length) return;
        for (let q = 0; q < Math.min(count, f.flows.length); q++) {
          const ph = time * speed + q * 0.31, n = Math.floor(ph), u = ph - n;
          const chain = f.flows[(q + n * count) % f.flows.length];
          const at = u * (chain.length - 1), i = Math.min(chain.length - 2, Math.floor(at)), a = chain[i], b = chain[i + 1], t = at - i;
          const x = X[a] + (X[b] - X[a]) * t, y = Y[a] + (Y[b] - Y[a]) * t, m = Math.min(V[a], V[b]) * amount * Math.sin(u * Math.PI);
          g.strokeStyle = '#d7bb98';
          g.lineWidth = 1.2;
          g.globalAlpha = m * 0.85;
          g.beginPath();
          g.moveTo(X[a], Y[a]);
          g.lineTo(x, y);
          g.stroke();
          g.fillStyle = '#f0e4d7';
          g.globalAlpha = m;
          g.beginPath();
          g.arc(x, y, 1.9, 0, 6.2832);
          g.fill();
        }
      };
      const rate = [0, 0.1, 0.16, 0.18], many = [0, 1, mobile ? 2 : 4, mobile ? 2 : 3];
      signals(A, outA * wired, many[ia], rate[ia]);
      signals(C, smooth(0.9, 1, k) * wired, many[ia + 1], rate[ia + 1]);

      // the nodes themselves: small, matte, the same ones from beginning to end
      g.fillStyle = '#eadccb';
      const dot = DOT[ia] + (DOT[ia + 1] - DOT[ia]) * smooth(0.5, 1, k);
      for (let i = 0; i < D.N; i++) {
        if (V[i] < 0.03) continue;
        g.globalAlpha = Math.min(0.9, V[i] * 0.85);
        g.beginPath();
        g.arc(X[i], Y[i], (1 + D.rank[i] * 0.5) * Z[i] * dot, 0, 6.2832);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    let raf = 0, visible = true;
    const start = performance.now();
    const frame = (now: number) => {
      raf = 0;
      draw(Math.max(0, now - start) / 1000); // the first frame's clock can start a touch before ours
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!reduced && visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const still = () => reduced && draw(9);
    still();
    wake();
    window.addEventListener('scroll', still, { passive: true });
    document.addEventListener('visibilitychange', wake);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', still);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [drive]);

  return <canvas ref={ref} className="mind" aria-hidden="true" />;
}
