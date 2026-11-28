/**
 * Line formations: every shape is drawn as K fine line segments (start xyz, end xyz).
 * Because every formation has the same K, the strokes can re-arrange from one drawing into the next.
 */

type V3 = [number, number, number];
type Poly = V3[];
export type Segs = Float32Array; // K * 6

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const len = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const polyLen = (p: Poly) => p.slice(1).reduce((s, q, i) => s + len(p[i], q), 0);

function resample(p: Poly, m: number): V3[] {
  const total = polyLen(p);
  const out: V3[] = [];
  for (let k = 0; k <= m; k++) {
    let d = (k / m) * total;
    let i = 0;
    while (i < p.length - 2 && d > len(p[i], p[i + 1])) d -= len(p[i], p[i + 1]), i++;
    const L = len(p[i], p[i + 1]) || 1;
    const f = Math.min(1, d / L);
    out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f, p[i][2] + (p[i + 1][2] - p[i][2]) * f]);
  }
  return out;
}

/** Distribute K segments over a set of polylines in proportion to their length. */
export function toSegs(polys: Poly[], K: number): Segs {
  const lens = polys.map(polyLen);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  const counts = lens.map((l) => Math.max(1, Math.floor((l / total) * K)));
  let diff = K - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; diff !== 0; i = (i + 1) % counts.length) {
    if (diff > 0) { counts[i]++; diff--; } else if (counts[i] > 1) { counts[i]--; diff++; }
  }
  const out = new Float32Array(K * 6);
  let o = 0;
  polys.forEach((p, i) => {
    const pts = resample(p, counts[i]);
    for (let k = 0; k < counts[i]; k++) {
      out.set(pts[k], o);
      out.set(pts[k + 1], o + 3);
      o += 6;
    }
  });
  return out;
}

const rect = (cx: number, cy: number, w: number, h: number, z = 0, r = 0): Poly => {
  if (!r) return [[cx - w / 2, cy - h / 2, z], [cx + w / 2, cy - h / 2, z], [cx + w / 2, cy + h / 2, z], [cx - w / 2, cy + h / 2, z], [cx - w / 2, cy - h / 2, z]];
  const pts: Poly = [];
  const corners: [number, number, number][] = [[cx + w / 2 - r, cy + h / 2 - r, 0], [cx - w / 2 + r, cy + h / 2 - r, Math.PI / 2], [cx - w / 2 + r, cy - h / 2 + r, Math.PI], [cx + w / 2 - r, cy - h / 2 + r, Math.PI * 1.5]];
  corners.forEach(([x, y, a0]) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (i / 6) * (Math.PI / 2);
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
    }
  });
  pts.push(pts[0]);
  return pts;
};
const circle = (cx: number, cy: number, r: number, z = 0, n = 40, from = 0, to = Math.PI * 2, ry = r): Poly =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry, z] as V3;
  });
const line = (a: V3, b: V3): Poly => [a, b];
const curve = (f: (u: number) => V3, n = 40): Poly => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/* ---------- From idea to reality ---------- */

export const lineForm = (K: number) => toSegs([line([-3.2, 0, 0], [3.2, 0, 0])], K);

const LAYOUT: [number, number, number, number][] = [
  [0, 0, 5.2, 3.2], [-1.6, 0.35, 1.6, 1.3], [0.35, 0.35, 1.9, 1.3], [1.95, 0.35, 0.9, 1.3], [-0.9, -0.95, 3.0, 0.5], [1.5, -0.95, 1.4, 0.5],
];
export const wireForm = (K: number) =>
  toSegs([...LAYOUT.map(([x, y, w, h]) => rect(x, y, w, h)), line([-2.6, 1.32, 0], [2.6, 1.32, 0])], K);

export const interfaceForm = (K: number) =>
  toSegs(
    [
      rect(0, 0, 5.2, 3.2, 0, 0.18),
      line([-2.45, 1.32, 0.05], [2.45, 1.32, 0.05]),
      rect(-1.6, 0.35, 1.5, 1.2, 0.35, 0.1),
      rect(0.35, 0.35, 1.8, 1.2, 0.6, 0.1),
      rect(1.95, 0.35, 0.8, 1.2, 0.25, 0.1),
      rect(-0.9, -0.95, 2.9, 0.42, 0.45, 0.2),
      rect(1.5, -0.95, 1.3, 0.42, 0.8, 0.2),
      line([-2.1, 0.6, 0.36], [-1.1, 0.6, 0.36]),
      line([-2.1, 0.35, 0.36], [-1.4, 0.35, 0.36]),
      line([-0.4, 0.6, 0.61], [1.0, 0.6, 0.61]),
      circle(1.95, 0.45, 0.25, 0.26, 24),
    ],
    K,
  );

export const codeForm = (K: number) => {
  const indents = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0, 1, 1, 0];
  const lens = [2.4, 3.1, 1.8, 2.6, 2.2, 3.4, 1.4, 2.0, 2.8, 1.6, 2.3, 3.0, 1.2, 2.0];
  const polys: Poly[] = [];
  indents.forEach((ind, r) => {
    const y = 1.75 - r * 0.27, z = -0.6 + r * 0.09;
    const x0 = -2.6 + ind * 0.45;
    // tokens with gaps
    let x = x0;
    const end = x0 + lens[r];
    while (x < end) {
      const w = Math.min(end - x, 0.35 + ((r * 7 + x * 13) % 1) * 0.55);
      polys.push(line([x, y, z], [x + w, y, z]));
      x += w + 0.12;
    }
  });
  return toSegs(polys, K);
};

export const NODES: V3[] = (() => {
  const s = seed;
  seed = 21;
  const pts: V3[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.4;
    const r = 1.3 + rand() * 1.6;
    pts.push([Math.cos(a) * r, (rand() - 0.5) * 2.4, Math.sin(a) * r * 0.7]);
  }
  pts.push([0, 0, 0]);
  seed = s;
  return pts;
})();

export const networkForm = (K: number) => {
  const polys: Poly[] = [];
  const hub = NODES.length - 1;
  NODES.forEach((p, i) => {
    polys.push(circle(p[0], p[1], i === hub ? 0.28 : 0.12, p[2], 16));
    if (i !== hub) polys.push(line(p, NODES[hub]));
    const j = (i + 1) % hub;
    if (i !== hub) polys.push(line(p, NODES[j]));
  });
  return toSegs(polys, K);
};

/* ---------- SADA: smart park → application ---------- */

export const parkForm = (K: number) =>
  toSegs(
    [
      rect(0, 0, 5.4, 3.4, 0, 0.25),
      curve((u) => [-2.5 + u * 5, Math.sin((u * 2 - 1) * 2.4) * 0.55 + 0.05, 0]),
      curve((u) => [-2.5 + u * 5, Math.cos((u * 2 - 1) * 1.8 + 0.6) * 0.75 - 0.25, 0]),
      circle(-1.3, 0.75, 0.95, 0, 40, 0, Math.PI * 2, 0.55),
      circle(1.15, 0.6, 0.75, 0, 40, 0, Math.PI * 2, 0.6),
      circle(0.2, -0.95, 1.25, 0, 40, 0, Math.PI * 2, 0.5),
      circle(-0.55, 0.05, 0.1, 0.02, 12), circle(-0.55, 0.05, 0.22, 0.02, 18),
      circle(0.75, -0.2, 0.1, 0.02, 12),
      circle(1.55, 1.1, 0.1, 0.02, 12),
      circle(-1.75, -0.65, 0.1, 0.02, 12),
    ],
    K,
  );

export const appForm = (K: number) =>
  toSegs(
    [
      rect(0, 0, 1.75, 3.45, 0, 0.24),
      line([-0.25, 1.58, 0], [0.25, 1.58, 0]),
      rect(0, 0.95, 1.38, 0.96, 0.02, 0.1),
      curve((u) => [-0.6 + u * 1.2, 0.85 + Math.sin(u * 5) * 0.16, 0.03]),
      circle(0.25, 0.98, 0.07, 0.03, 10),
      ...[0, 1, 2].flatMap((r) => {
        const y = 0.05 - r * 0.46;
        return [rect(0, y, 1.38, 0.34, 0.02, 0.08), line([-0.55, y - 0.06, 0.03], [-0.55 + [0.78, 0.5, 0.9][r], y - 0.06, 0.03]), line([-0.55, y + 0.07, 0.03], [-0.2, y + 0.07, 0.03])];
      }),
      rect(-0.2, -1.38, 0.96, 0.34, 0.02, 0.17),
      circle(-0.55, -1.38, 0.08, 0.03, 10),
      rect(0.5, -1.38, 0.34, 0.34, 0.02, 0.17),
    ],
    K,
  );

/* ---------- GROW: dimensions → pathways ---------- */

const pentagon = (r: number, prof?: number[]): Poly =>
  Array.from({ length: 6 }, (_, i) => {
    const a = ((i % 5) / 5) * Math.PI * 2 + Math.PI / 2;
    const rr = r * (prof ? prof[i % 5] : 1);
    return [Math.cos(a) * rr, Math.sin(a) * rr, 0] as V3;
  });

export const dimensionsForm = (K: number) =>
  toSegs(
    [
      pentagon(0.55), pentagon(1.1), pentagon(1.65),
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        return line([0, 0, 0], [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0]);
      }),
      pentagon(1.65, [0.85, 0.55, 0.95, 0.65, 0.75]).map((p) => [p[0], p[1], 0.05] as V3),
    ],
    K,
  );

export const pathwaysForm = (K: number) => {
  const ends: [number, number][] = [[-1.9, 1.5], [-0.8, 1.85], [0.4, 1.95], [1.4, 1.6], [2.0, 0.9]];
  return toSegs(
    [
      curve((u) => [Math.sin(u * 2) * 0.06, -1.95 + u * 1.45, 0], 20),
      ...ends.map(([ex, ey]) =>
        curve((u) => {
          const cx = ex * 0.15, cy = ey * 0.55, sy = -0.5;
          return [2 * (1 - u) * u * cx + u * u * ex, (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey, 0];
        }),
      ),
      ...ends.map(([ex, ey]) => circle(ex, ey, 0.12, 0, 14)),
      // a single quiet leaf at one route — the botanical echo
      curve((u) => {
        const a = u * Math.PI * 2;
        return [0.4 + Math.sin(a) * 0.12, 1.95 + 0.25 + Math.cos(a) * 0.25, 0];
      }, 24),
    ],
    K,
  );
};

/* ---------- Principles ---------- */

export const orbitForm = (K: number) =>
  toSegs([circle(0, 0, 1.7, 0, 60, 0, Math.PI * 1.75), curve((u) => [Math.cos(Math.PI * 1.75) * (1.7 + u * 1.2), Math.sin(Math.PI * 1.75) * (1.7 + u * 1.2), 0], 10), circle(0, 0, 0.9, 0, 40)], K);

export const latticeForm = (K: number) => {
  const polys: Poly[] = [];
  const g = [-1.5, -0.5, 0.5, 1.5];
  g.forEach((a) => g.forEach((b) => {
    polys.push(line([-1.5, a, b], [1.5, a, b]));
    polys.push(line([a, -1.5, b], [a, 1.5, b]));
  }));
  return toSegs(polys, K);
};

export const spiralForm = (K: number) =>
  toSegs([curve((u) => {
    const a = u * Math.PI * 2 * 4.5;
    const r = 0.15 + u * 1.9;
    return [Math.cos(a) * r, Math.sin(a) * r, (u - 0.5) * 2];
  }, 200)], K);

export const cubeForm = (K: number) => {
  const s = 1.3;
  const v = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const e: Poly[] = [];
  const c = [-1, 1];
  c.forEach((a) => c.forEach((b) => {
    e.push(line(v(-1, a, b), v(1, a, b)), line(v(a, -1, b), v(a, 1, b)), line(v(a, b, -1), v(a, b, 1)));
  }));
  const t = 0.45;
  c.forEach((a) => c.forEach((b) => {
    e.push(line(v(-t, a * t, b * t), v(t, a * t, b * t)), line(v(a * t, -t, b * t), v(a * t, t, b * t)), line(v(a * t, b * t, -t), v(a * t, b * t, t)));
  }));
  return toSegs(e, K);
};

export const ripplesForm = (K: number) =>
  toSegs([0.3, 0.75, 1.2, 1.65, 2.1].map((r, i) => circle(0, 0, r, i * 0.04, 60, 0, Math.PI * 2, r * 0.42)), K);

/* ---------- AI Pioneers — a neural network ---------- */

export const LAYERS = [4, 6, 6, 3];
export function neuralLayout() {
  const nodes: V3[][] = LAYERS.map((n, l) =>
    Array.from({ length: n }, (_, i) => [(l - (LAYERS.length - 1) / 2) * 1.55, (i - (n - 1) / 2) * 0.62, Math.sin(i + l) * 0.25] as V3),
  );
  const edges: [V3, V3, number][] = [];
  for (let l = 0; l < nodes.length - 1; l++) nodes[l].forEach((a) => nodes[l + 1].forEach((b) => edges.push([a, b, l])));
  return { nodes, edges };
}
