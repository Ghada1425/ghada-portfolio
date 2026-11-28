/**
 * Procedural point formations. Every formation has the same count so
 * particles can travel from one shape to the next.
 */

type F = Float32Array;
const rand = mulberry(7);
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = (a = 1) => (rand() - 0.5) * 2 * a;

type Rect = [number, number, number, number]; // cx, cy, w, h

function sampleRectEdge([cx, cy, w, h]: Rect) {
  const per = 2 * (w + h);
  let d = rand() * per;
  if (d < w) return [cx - w / 2 + d, cy + h / 2];
  d -= w;
  if (d < h) return [cx + w / 2, cy + h / 2 - d];
  d -= h;
  if (d < w) return [cx + w / 2 - d, cy - h / 2];
  d -= w;
  return [cx - w / 2, cy - h / 2 + d];
}

/** Rectangles of a screen layout (phone + desktop pair). */
const LAYOUT: Rect[] = [
  [0, 0, 5.2, 3.2], // frame
  [0, 1.32, 5.2, 0.0], // header line
  [-1.6, 0.35, 1.6, 1.3],
  [0.35, 0.35, 1.9, 1.3],
  [1.95, 0.35, 0.9, 1.3],
  [-0.9, -0.95, 3.0, 0.5],
  [1.5, -0.95, 1.4, 0.5],
];

export function line(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * 6.4;
    out[i * 3] = x;
    out[i * 3 + 1] = r(0.012);
    out[i * 3 + 2] = r(0.012);
  }
  return out;
}

export function wireframe(n: number): F {
  const out = new Float32Array(n * 3);
  const weights = LAYOUT.map(([, , w, h]) => 2 * (w + h) + 0.01);
  const total = weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let pick = rand() * total;
    let k = 0;
    while (pick > weights[k]) pick -= weights[k++];
    const [x, y] = sampleRectEdge(LAYOUT[k]);
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = r(0.02);
  }
  return out;
}

/** Filled, layered interface: cards float at slightly different depths. */
export function interfaceForm(n: number): F {
  const out = new Float32Array(n * 3);
  const blocks: [number, number, number, number, number][] = [
    [0, 1.48, 5.0, 0.22, 0.0],
    [-1.6, 0.35, 1.5, 1.2, 0.35],
    [0.35, 0.35, 1.8, 1.2, 0.6],
    [1.95, 0.35, 0.8, 1.2, 0.25],
    [-0.9, -0.95, 2.9, 0.42, 0.45],
    [1.5, -0.95, 1.3, 0.42, 0.8],
  ];
  const edgeShare = 0.35;
  for (let i = 0; i < n; i++) {
    if (rand() < edgeShare) {
      const [x, y] = sampleRectEdge(LAYOUT[0]);
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = 0;
      continue;
    }
    const [cx, cy, w, h, z] = blocks[Math.floor(rand() * blocks.length)];
    // denser near the block's edges → reads as a designed surface
    const ex = rand() < 0.5 ? (rand() < 0.5 ? -1 : 1) * (0.5 - Math.pow(rand(), 3) * 0.5) : r(0.5);
    const ey = r(0.5);
    out[i * 3] = cx + ex * w;
    out[i * 3 + 1] = cy + ey * h;
    out[i * 3 + 2] = z + r(0.02);
  }
  return out;
}

/** Lines of "code": indented rows receding in depth. */
export function codeForm(n: number): F {
  const out = new Float32Array(n * 3);
  const rows = 14;
  const indents = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 0, 1, 1, 0];
  const lengths = [2.4, 3.1, 1.8, 2.6, 2.2, 3.4, 1.4, 2.0, 2.8, 1.6, 2.3, 3.0, 1.2, 2.0];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(rand() * rows);
    const y = 1.75 - row * 0.27;
    const start = -2.6 + indents[row] * 0.45;
    // tokens: gaps inside a line
    let x = start + rand() * lengths[row];
    const token = Math.floor((x - start) / 0.55);
    if (token % 3 === 2) x += 0.08;
    out[i * 3] = x;
    out[i * 3 + 1] = y + r(0.015);
    out[i * 3 + 2] = -0.6 + row * 0.09 + r(0.02);
  }
  return out;
}

export const NODE_POINTS: [number, number, number][] = (() => {
  const pts: [number, number, number][] = [];
  const nr = mulberry(21);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + nr() * 0.4;
    const rad = 1.2 + nr() * 1.9;
    pts.push([Math.cos(a) * rad, (nr() - 0.5) * 2.6, Math.sin(a) * rad * 0.8]);
  }
  pts.push([0, 0, 0]);
  return pts;
})();

/** Edges between nodes (nearest neighbours + hub). */
export const NODE_EDGES: [number, number][] = (() => {
  const e: [number, number][] = [];
  const P = NODE_POINTS;
  for (let i = 0; i < P.length - 1; i++) {
    e.push([i, P.length - 1]);
    let best = -1, bd = 1e9;
    for (let j = 0; j < P.length - 1; j++) {
      if (j === i) continue;
      const d = (P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2 + (P[i][2] - P[j][2]) ** 2;
      if (d < bd) { bd = d; best = j; }
    }
    if (best > i) e.push([i, best]);
  }
  return e;
})();

export function nodes(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = NODE_POINTS[i % NODE_POINTS.length];
    const hub = i % NODE_POINTS.length === NODE_POINTS.length - 1;
    const s = hub ? 0.32 : 0.14;
    // gaussian-ish cluster
    const rr = Math.pow(rand(), 1.8) * s;
    const th = rand() * Math.PI * 2, ph = Math.acos(r(1));
    out[i * 3] = p[0] + rr * Math.sin(ph) * Math.cos(th);
    out[i * 3 + 1] = p[1] + rr * Math.cos(ph);
    out[i * 3 + 2] = p[2] + rr * Math.sin(ph) * Math.sin(th);
  }
  return out;
}

/** All particles fold into a seed (ellipsoid) at an offset. */
export function seed(n: number, oy: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = rand() * Math.PI * 2, ph = Math.acos(r(1));
    const rr = 0.85 + rand() * 0.15;
    out[i * 3] = 0.16 * rr * Math.sin(ph) * Math.cos(th);
    out[i * 3 + 1] = oy + 0.24 * rr * Math.cos(ph);
    out[i * 3 + 2] = 0.16 * rr * Math.sin(ph) * Math.sin(th);
  }
  return out;
}

/* ---------- principles ---------- */

/** Curiosity — an open orbit with a single point wandering out. */
export function orbit(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 1.0;
    const open = a > Math.PI * 1.75 ? (a - Math.PI * 1.75) * 0.9 : 0;
    const rad = 1.7 + open + r(0.03);
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad + r(0.03);
    out[i * 3 + 2] = Math.sin(a * 2) * 0.25;
  }
  return out;
}

/** Analysis — an ordered lattice seen in depth. */
export function lattice(n: number): F {
  const out = new Float32Array(n * 3);
  const side = Math.ceil(Math.cbrt(n));
  for (let i = 0; i < n; i++) {
    const x = i % side, y = Math.floor(i / side) % side, z = Math.floor(i / (side * side));
    const s = 3.2 / (side - 1);
    out[i * 3] = x * s - 1.6;
    out[i * 3 + 1] = y * s - 1.6;
    out[i * 3 + 2] = z * s - 1.6;
  }
  return out;
}

/** Creativity — a spiral that leaves the plane. */
export function spiral(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const a = k * Math.PI * 2 * 5;
    const rad = 0.2 + k * 2.0;
    out[i * 3] = Math.cos(a) * rad + r(0.04);
    out[i * 3 + 1] = Math.sin(a) * rad + r(0.04);
    out[i * 3 + 2] = (k - 0.5) * 2.2;
  }
  return out;
}

/** Execution — a solid, structured form (surface of a cube). */
export function cube(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const face = Math.floor(rand() * 6);
    const u = r(1.25), v = r(1.25), s = 1.25;
    const p = [u, v, s];
    const axis = face % 3;
    const sign = face < 3 ? 1 : -1;
    const q = axis === 0 ? [p[2] * sign, p[0], p[1]] : axis === 1 ? [p[0], p[2] * sign, p[1]] : [p[0], p[1], p[2] * sign];
    out[i * 3] = q[0];
    out[i * 3 + 1] = q[1];
    out[i * 3 + 2] = q[2];
  }
  return out;
}

/** Impact — ripples spreading outward from a point. */
export function ripples(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const ring = Math.floor(rand() * 5);
    const a = rand() * Math.PI * 2;
    const rad = 0.25 + ring * 0.55 + r(0.03);
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad * 0.42 + ring * 0.03 * Math.sin(a * 3);
    out[i * 3 + 2] = Math.sin(a) * rad * 0.9;
  }
  return out;
}

/* ---------- SADA: smart park → application ---------- */

/** An abstract park map: winding paths, soft zones and a few marked points. */
export function parkMap(n: number): F {
  const out = new Float32Array(n * 3);
  const zones: [number, number, number, number][] = [
    [-1.3, 0.75, 0.95, 0.55], [1.15, 0.6, 0.75, 0.6], [0.2, -0.9, 1.25, 0.5],
  ];
  const pins: [number, number][] = [[-0.55, 0.05], [0.75, -0.2], [1.55, 1.1], [-1.75, -0.65]];
  for (let i = 0; i < n; i++) {
    const k = rand();
    let x = 0, y = 0;
    if (k < 0.42) {
      // two winding paths
      const u = rand() * 2 - 1;
      const which = rand() < 0.55;
      x = u * 2.5;
      y = which ? Math.sin(u * 2.4) * 0.55 + 0.05 : Math.cos(u * 1.8 + 0.6) * 0.75 - 0.25;
      x += r(0.015); y += r(0.015);
    } else if (k < 0.82) {
      // zone outlines (ellipses)
      const [cx, cy, rx, ry] = zones[Math.floor(rand() * zones.length)];
      const a = rand() * Math.PI * 2;
      x = cx + Math.cos(a) * rx + r(0.02);
      y = cy + Math.sin(a) * ry + r(0.02);
    } else if (k < 0.92) {
      const [px, py] = pins[Math.floor(rand() * pins.length)];
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.09;
      x = px + Math.cos(a) * rr; y = py + Math.sin(a) * rr;
    } else {
      // map frame
      const [fx, fy] = sampleRectEdge([0, 0, 5.4, 3.4]);
      x = fx; y = fy;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = r(0.03);
  }
  return out;
}

/** A mobile application: phone frame, a map card, three indicator rows, assistant bar. */
export function appForm(n: number): F {
  const out = new Float32Array(n * 3);
  const W = 1.7, H = 3.4;
  const parts: { w: number; fn: () => [number, number] }[] = [
    { w: 0.3, fn: () => sampleRectEdge([0, 0, W, H]) as [number, number] },
    { w: 0.22, fn: () => { // map card, filled lightly
      const x = r(0.68), y = 0.95 + r(0.48);
      return rand() < 0.5 ? (sampleRectEdge([0, 0.95, 1.36, 0.96]) as [number, number]) : [x, y + Math.sin(x * 4) * 0.05];
    } },
    { w: 0.33, fn: () => { // three indicator rows with bars
      const row = Math.floor(rand() * 3);
      const y = 0.05 - row * 0.46;
      if (rand() < 0.45) return sampleRectEdge([0, y, 1.36, 0.34]) as [number, number];
      const len = [0.78, 0.5, 0.9][row];
      return [-0.15 + rand() * len - 0.1, y - 0.06];
    } },
    { w: 0.15, fn: () => sampleRectEdge([-0.2, -1.38, 0.96, 0.34]) as [number, number] },
  ];
  const total = parts.reduce((a, p) => a + p.w, 0);
  for (let i = 0; i < n; i++) {
    let pick = rand() * total, k = 0;
    while (pick > parts[k].w) pick -= parts[k++].w;
    const [x, y] = parts[k].fn();
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = r(0.02);
  }
  return out;
}

/* ---------- GROW: dimensions → pathways ---------- */

/** Assessment dimensions: five axes, concentric rings, one individual profile. */
export function dimensions(n: number): F {
  const out = new Float32Array(n * 3);
  const prof = [0.85, 0.55, 0.95, 0.65, 0.75];
  for (let i = 0; i < n; i++) {
    const k = rand();
    let x = 0, y = 0;
    if (k < 0.3) {
      const ring = 1 + Math.floor(rand() * 3);
      const a = rand() * Math.PI * 2;
      x = Math.cos(a) * ring * 0.55; y = Math.sin(a) * ring * 0.55;
    } else if (k < 0.5) {
      const ax = Math.floor(rand() * 5), a = (ax / 5) * Math.PI * 2 + Math.PI / 2, u = rand() * 1.7;
      x = Math.cos(a) * u; y = Math.sin(a) * u;
    } else {
      // the profile polygon, densest — "one person's shape"
      const seg = Math.floor(rand() * 5), f = rand();
      const a0 = (seg / 5) * Math.PI * 2 + Math.PI / 2, a1 = ((seg + 1) / 5) * Math.PI * 2 + Math.PI / 2;
      const r0 = prof[seg] * 1.65, r1 = prof[(seg + 1) % 5] * 1.65;
      x = Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f + r(0.02);
      y = Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f + r(0.02);
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = r(0.04);
  }
  return out;
}

/** Development pathways: a root dividing into distinct, gently curving routes (a quiet botanical echo). */
export function pathways(n: number): F {
  const out = new Float32Array(n * 3);
  const ends: [number, number][] = [[-1.9, 1.5], [-0.8, 1.85], [0.4, 1.95], [1.4, 1.6], [2.0, 0.9]];
  for (let i = 0; i < n; i++) {
    const k = rand();
    let x = 0, y = 0;
    if (k < 0.18) {
      const u = rand();
      x = Math.sin(u * 2) * 0.08; y = -1.9 + u * 1.4;
    } else if (k < 0.9) {
      const [ex, ey] = ends[Math.floor(rand() * ends.length)];
      const u = rand();
      const sx = 0, sy = -0.5;
      // quadratic curve root → bend → end
      const cx = ex * 0.15, cy = ey * 0.55;
      x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex;
      y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey;
    } else {
      // small milestone nodes at the end of each route
      const [ex, ey] = ends[Math.floor(rand() * ends.length)];
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.11;
      x = ex + Math.cos(a) * rr; y = ey + Math.sin(a) * rr;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y - 0.1;
    out[i * 3 + 2] = r(0.03);
  }
  return out;
}

/** Scattered, unformed dots — the beginning of every idea. */
export function scatter(n: number): F {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = r(3.2);
    out[i * 3 + 1] = r(2.0);
    out[i * 3 + 2] = r(0.8);
  }
  return out;
}
