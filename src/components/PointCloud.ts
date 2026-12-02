/**
 * A small 3D point-cloud engine on Canvas 2D: thousands of soft, semi-transparent points sampled
 * on 3D surfaces, projected in perspective, and morphed from one formation to the next.
 * Rendering is a pure function of (from, to, k, yaw), so scroll can drive it in both directions.
 */
export type V3 = [number, number, number];
export type Cloud = V3[];

/* ------------------------------------------------------------------ */
/* deterministic random                                                */
/* ------------------------------------------------------------------ */
export function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/* ------------------------------------------------------------------ */
/* samplers                                                            */
/* ------------------------------------------------------------------ */

/** points on a tube following a polyline (arc-length uniform) */
export function tube(path: V3[], radius: number, n: number, r: () => number): Cloud {
  const lens: number[] = [0];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    lens.push(lens[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const total = lens[lens.length - 1] || 1;
  const out: Cloud = [];
  for (let k = 0; k < n; k++) {
    const d = r() * total;
    let i = 1;
    while (i < lens.length - 1 && lens[i] < d) i++;
    const a = path[i - 1], b = path[i];
    const t = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // offset on a random direction (cheap, reads as a soft tube)
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const rr = radius * (0.65 + 0.35 * r());
    out.push([p[0] + s * Math.cos(th) * rr, p[1] + u * rr, p[2] + s * Math.sin(th) * rr]);
  }
  return out;
}

/** surface of revolution around the y axis; profile is [[y, radius], …] */
export function lathe(profile: [number, number][], n: number, r: () => number, cx = 0, cz = 0): Cloud {
  const segs: { a: [number, number]; b: [number, number]; w: number }[] = [];
  let total = 0;
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]) * ((a[1] + b[1]) / 2 + 0.02);
    segs.push({ a, b, w });
    total += w;
  }
  const out: Cloud = [];
  for (let k = 0; k < n; k++) {
    let d = r() * total;
    let s = segs[0];
    for (const g of segs) {
      if (d <= g.w) {
        s = g;
        break;
      }
      d -= g.w;
    }
    const t = r();
    const y = s.a[0] + (s.b[0] - s.a[0]) * t;
    const rad = s.a[1] + (s.b[1] - s.a[1]) * t;
    const th = r() * Math.PI * 2;
    out.push([cx + Math.cos(th) * rad, y, cz + Math.sin(th) * rad]);
  }
  return out;
}

/** torus; axis: 'y' lies flat (ring in xz), 'z' faces the viewer (ring in xy) */
export function torus(R: number, rr: number, n: number, r: () => number, c: V3 = [0, 0, 0], axis: 'y' | 'z' = 'z', arc = Math.PI * 2, start = 0): Cloud {
  const out: Cloud = [];
  for (let k = 0; k < n; k++) {
    const u = start + r() * arc, v = r() * Math.PI * 2;
    const ring = R + rr * Math.cos(v);
    const a = ring * Math.cos(u), b = ring * Math.sin(u), h = rr * Math.sin(v);
    out.push(axis === 'z' ? [c[0] + a, c[1] + b, c[2] + h] : [c[0] + a, c[1] + h, c[2] + b]);
  }
  return out;
}

/** sphere surface */
export function sphere(rad: number, n: number, r: () => number, c: V3 = [0, 0, 0]): Cloud {
  return Array.from({ length: n }, () => {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    return [c[0] + s * Math.cos(th) * rad, c[1] + u * rad, c[2] + s * Math.sin(th) * rad] as V3;
  });
}

/** axis-aligned box surface */
export function box(min: V3, max: V3, n: number, r: () => number): Cloud {
  const [dx, dy, dz] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const areas = [dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy];
  const total = areas.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, () => {
    let d = r() * total, f = 0;
    while (f < 5 && d > areas[f]) d -= areas[f++];
    const a = r(), b = r();
    const x = min[0] + a * dx, y = min[1] + b * dy;
    if (f === 0) return [min[0], min[1] + a * dy, min[2] + b * dz] as V3;
    if (f === 1) return [max[0], min[1] + a * dy, min[2] + b * dz] as V3;
    if (f === 2) return [min[0] + a * dx, min[1], min[2] + b * dz] as V3;
    if (f === 3) return [min[0] + a * dx, max[1], min[2] + b * dz] as V3;
    if (f === 4) return [x, y, min[2]] as V3;
    return [x, y, max[2]] as V3;
  });
}

/** flat disc in the xy plane */
export function disc(rad: number, n: number, r: () => number, c: V3 = [0, 0, 0], depth = 0.04): Cloud {
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
    return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, c[2] + (r() - 0.5) * depth] as V3;
  });
}

/** loose scattered field */
export function scatter(n: number, r: () => number, sx = 1.5, sy = 1, sz = 1): Cloud {
  return Array.from({ length: n }, () => [(r() * 2 - 1) * sx, (r() * 2 - 1) * sy, (r() * 2 - 1) * sz] as V3);
}

/** shuffle into a stable random order, then cut or repeat to exactly n points */
export function fit(c: Cloud, n: number, r: () => number): Cloud {
  const a = c.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const out: Cloud = [];
  for (let i = 0; i < n; i++) out.push(a[i % a.length]);
  return out;
}

/* ------------------------------------------------------------------ */
/* mesh: a light wireframe that gives each form its structure          */
/* ------------------------------------------------------------------ */
export type Mesh = Uint16Array; // pairs of point indices

/**
 * Link the first `m` points of a finished form to their nearest neighbours (within maxD),
 * so the cloud reads as a woven, glassy mesh. Indices are shared by every form, which is
 * what lets the mesh travel with the points while they morph.
 */
export function buildMesh(c: Cloud, m: number, k = 2, maxD = 0.22): Mesh {
  const n = Math.min(m, c.length);
  const pairs: number[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    const a = c[i];
    const best: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const b = c[j];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d > maxD) continue;
      best.push([d, j]);
    }
    best.sort((x, y) => x[0] - y[0]);
    for (const [, j] of best.slice(0, k)) {
      const key = i < j ? i * 65536 + j : j * 65536 + i;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push(i, j);
    }
  }
  return Uint16Array.from(pairs);
}

/* ------------------------------------------------------------------ */
/* renderer                                                            */
/* ------------------------------------------------------------------ */
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** planes and polylines that give a finished form its clean geometry */
export type Solid = { faces: V3[][]; wires: V3[][] };

export type View = { yaw: number; pitch: number; scale: number; cx?: number; cy?: number; alpha?: number };

export class PointRenderer {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D | null;
  w = 0;
  h = 0;
  dpr = 1;
  delay: Float32Array;
  seedSize: Float32Array;
  n: number;

  constructor(canvas: HTMLCanvasElement, n: number, seed = 3) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.n = n;
    const r = rng(seed);
    this.delay = new Float32Array(n).map(() => r());
    this.seedSize = new Float32Array(n).map(() => r());
  }

  resize() {
    const b = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = b.width;
    this.h = b.height;
    this.canvas.width = Math.max(1, Math.round(b.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(b.height * this.dpr));
  }

  /** draw `from` morphing into `to` at k (0→1), seen from `view` */
  /** the last view, kept so translucent planes and edges can share it */
  private last: { cy: number; sy: number; cp: number; sp: number; ox: number; oy: number; S: number; A: number } | null = null;

  /** translucent planes and fine edges over the current points (same projection), at strength `amount` */
  solid(shape: Solid | undefined, amount: number) {
    const g = this.g, v = this.last;
    if (!g || !v || !shape || amount < 0.01) return;
    const to = (p: V3) => {
      const x1 = p[0] * v.cy - p[2] * v.sy, z1 = p[0] * v.sy + p[2] * v.cy;
      const y1 = p[1] * v.cp - z1 * v.sp, z2 = p[1] * v.sp + z1 * v.cp;
      const q = 3.4 / (3.4 + z2);
      return [v.ox + x1 * v.S * q, v.oy - y1 * v.S * q];
    };
    g.fillStyle = '#d7bb98';
    g.globalAlpha = v.A * amount * 0.045;
    for (const f of shape.faces) {
      g.beginPath();
      f.forEach((p, i) => {
        const [x, y] = to(p);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.fill();
    }
    g.strokeStyle = '#e6d2b6';
    g.lineWidth = 0.75;
    g.globalAlpha = v.A * amount * 0.4;
    g.beginPath();
    for (const w of shape.wires) w.forEach((p, i) => {
      const [x, y] = to(p);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
    g.globalAlpha = 1;
  }

  px = new Float32Array(0);
  py = new Float32Array(0);
  pa = new Float32Array(0);

  /** draw `from` morphing into `to`; optional meshes fade out (from) and in (to) as the form completes */
  draw(from: Cloud, to: Cloud, k: number, view: View, meshFrom?: Mesh, meshTo?: Mesh) {
    const g = this.g;
    if (!g || !this.w) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#e9dccb';
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
    const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const ox = view.cx ?? this.w / 2, oy = view.cy ?? this.h / 2;
    const S = view.scale;
    const A = view.alpha ?? 1;
    const f = 3.4;
    this.last = { cy, sy, cp, sp, ox, oy, S, A };
    if (this.px.length !== this.n) {
      this.px = new Float32Array(this.n);
      this.py = new Float32Array(this.n);
      this.pa = new Float32Array(this.n);
    }
    for (let i = 0; i < this.n; i++) {
      const t = ease(clamp((k - this.delay[i] * 0.35) / 0.65));
      const a = from[i], b = to[i];
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      // yaw, then pitch
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y1 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const p = f / (f + z2);
      const px = ox + x1 * S * p;
      const py = oy - y1 * S * p;
      const depth = clamp((1.2 - z2) / 2.4);
      const size = (0.7 + this.seedSize[i] * 0.9) * (0.75 + p * 0.35);
      g.globalAlpha = A * (0.13 + depth * 0.38) * (0.6 + this.seedSize[i] * 0.4);
      g.fillRect(px - size / 2, py - size / 2, size, size);
      this.px[i] = px;
      this.py[i] = py;
      this.pa[i] = 0.35 + depth * 0.65;
    }
    // the wireframe: the previous form's mesh dissolves as points leave, the new one weaves in at the end
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#efe2cf';
    g.lineWidth = 0.5;
    const mesh = (m: Mesh | undefined, amount: number) => {
      if (!m || amount <= 0.01) return;
      g.globalAlpha = A * 0.24 * amount;
      g.beginPath();
      for (let e = 0; e < m.length; e += 2) {
        const i = m[e], j = m[e + 1];
        if (this.pa[i] < 0.5 && this.pa[j] < 0.5) continue; // the far side stays quiet
        g.moveTo(this.px[i], this.py[i]);
        g.lineTo(this.px[j], this.py[j]);
      }
      g.stroke();
    };
    mesh(meshFrom, 1 - smoothstep(0, 0.22, k));
    mesh(meshTo, smoothstep(0.72, 1, k));
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
}
