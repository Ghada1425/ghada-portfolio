import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { whenNear } from '../hooks/scroll';
import { PointRenderer, rng, tube, torus, sphere, scatter, fit, type Cloud, type Solid, type V3 } from './PointCloud';

/**
 * OTHER PROJECTS — one cloud of points behind the timeline. Each project gives it a form that reflects
 * what the project does, and scroll turns one form into the next:
 *   01 ReleasePulse AI Agent          — a decision network: many signals, one verdict
 *   02 Dynamic Tickets Dashboard      — tickets floating in their lanes
 *   03 Compliance Automation Tool     — files travelling one line through a processing gate
 *   04 Digital Performance Dashboard  — a field of data columns
 *   05 Circulars Dashboard            — layers of documents narrowing into one path
 * They are atmosphere, not interfaces: no screens are imitated here.
 *
 * `set(u)`: u runs 0→n while the n projects pass the middle of the screen. A form is complete while its
 * project is being read and only changes around the hand-over between two projects.
 */
export type FormsApi = { set: (u: number, presence: number) => void };

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Form = { cloud: Cloud; solid: Solid };

/** a thin translucent box: points settle mostly on its edges, then its planes and outline appear */
function slab(c: V3, w: number, h: number, d: number, n: number, r: () => number, out: Form) {
  const v = (x: number, y: number, z: number): V3 => [c[0] + x * w, c[1] + y * h, c[2] + z * d];
  const P = [v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1), v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)];
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const len = E.map(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]));
  const sum = len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    if (r() < 0.68) {
      let t = r() * sum, e = 0;
      while (e < 11 && t > len[e]) t -= len[e++];
      const [a, b] = E[e], k = r();
      out.cloud.push([P[a][0] + (P[b][0] - P[a][0]) * k, P[a][1] + (P[b][1] - P[a][1]) * k, P[a][2] + (P[b][2] - P[a][2]) * k]);
    } else out.cloud.push(v(r() * 2 - 1, r() * 2 - 1, r() < 0.5 ? -1 : 1));
  }
  // the broadest faces carry the glass; all edges are drawn
  const faces = [[0, 1, 2, 3], [4, 5, 6, 7], [3, 2, 6, 7], [0, 1, 5, 4], [0, 3, 7, 4], [1, 2, 6, 5]];
  out.solid.faces.push(...faces.map((f) => f.map((i) => P[i])));
  E.forEach(([a, b]) => out.solid.wires.push([P[a], P[b]]));
}
const ringPts = (R: number, c: V3, seg = 72): V3[] => Array.from({ length: seg + 1 }, (_, i) => [c[0] + Math.cos((i / seg) * 6.2832) * R, c[1] + Math.sin((i / seg) * 6.2832) * R, c[2]] as V3);

function forms(n: number): { start: Cloud; list: Form[] } {
  const r = rng(71);
  const k = (f: number) => Math.max(4, Math.round(n * f));
  const mk = (): Form => ({ cloud: [], solid: { faces: [], wires: [] } });

  // 01 — layered decision network: many signals, one verdict
  const net = mk();
  const layers: V3[][] = [4, 6, 5, 3, 1].map((c, li) =>
    Array.from({ length: c }, (_, i) => [-1.05 + li * 0.52, c === 1 ? 0 : (i / (c - 1) - 0.5) * (li === 1 ? 1.5 : 1.25), c === 1 ? 0 : Math.sin(i * 2.1 + li * 1.3) * 0.34] as V3),
  );
  const links: [V3, V3][] = [];
  layers.slice(0, -1).forEach((L, li) => L.forEach((a, i) => {
    const next = layers[li + 1];
    [0, 1].forEach((o) => {
      const j = Math.min(next.length - 1, Math.round((i / Math.max(1, L.length - 1)) * (next.length - 1)) + (o ? (i % 2 ? -1 : 1) : 0));
      if (next[j]) links.push([a, next[j]]);
    });
  }));
  links.forEach((l) => {
    net.cloud.push(...tube(l, 0.005, k(0.42 / links.length), r));
    net.solid.wires.push(l);
  });
  layers.flat().forEach((c, i, all) => net.cloud.push(...sphere(i === all.length - 1 ? 0.15 : 0.055, k(i === all.length - 1 ? 0.14 : 0.44 / all.length), r, c)));
  net.solid.wires.push(ringPts(0.21, layers[4][0]));

  // 02 — tickets floating in three lanes, at different depths
  const tickets = mk();
  const lanes = [3, 2, 3], total = 8;
  lanes.forEach((c, x) => {
    const cx = -0.8 + x * 0.8;
    for (let i = 0; i < c; i++) {
      const cy = 0.58 - i * 0.54 - (x === 1 ? 0.27 : 0), z = Math.sin(x * 2.4 + i * 1.7) * 0.26;
      slab([cx, cy, z], 0.31, 0.19, 0.022, k(0.86 / total), r, tickets);
      tickets.solid.wires.push([[cx - 0.22, cy + 0.08, z + 0.03], [cx + 0.1, cy + 0.08, z + 0.03]], [[cx - 0.22, cy, z + 0.03], [cx + 0.02, cy, z + 0.03]]);
      tickets.cloud.push(...sphere(0.03, k(0.14 / total), r, [cx + 0.22, cy - 0.09, z + 0.04]));
    }
  });

  // 03 — files on one line, passing through a gate and leaving in order
  const flow = mk();
  const path: V3[] = Array.from({ length: 60 }, (_, i) => {
    const t = i / 59;
    return [-1.2 + t * 2.4, Math.sin(t * Math.PI * 2) * 0.2, Math.cos(t * Math.PI * 2) * 0.22 - 0.2];
  });
  flow.cloud.push(...tube(path, 0.008, k(0.1), r), ...torus(0.56, 0.016, k(0.17), r, [0, 0, -0.42], 'z'), ...torus(0.68, 0.008, k(0.1), r, [0, 0, -0.42], 'z'));
  flow.solid.wires.push(path, ringPts(0.56, [0, 0, -0.42]), ringPts(0.68, [0, 0, -0.42]));
  [0.04, 0.2, 0.36, 0.64, 0.8, 0.96].forEach((t, i) => {
    const c = path[Math.round(t * 59)];
    if (i < 3) slab([c[0], c[1] + (i % 2 ? 0.07 : -0.05), c[2]], 0.12, 0.16, 0.014, k(0.63 / 6), r, flow);
    else slab(c, 0.1, 0.1, 0.1, k(0.63 / 6), r, flow);
  });

  // 04 — a field of data columns with one line of insight above them
  const bars = mk();
  const nx = 6, nz = 3;
  const hgt = (x: number, z: number) => 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(x * 1.05 + z * 0.8)) + x * 0.085;
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
    const px = -0.95 + (x / (nx - 1)) * 1.9, pz = -0.48 + (z / (nz - 1)) * 0.96, h = hgt(x, z);
    slab([px, -0.58 + h / 2, pz], 0.1, h / 2, 0.1, k(0.88 / (nx * nz)), r, bars);
  }
  const ribbon: V3[] = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 39) * (nx - 1);
    return [-0.95 + (t / (nx - 1)) * 1.9, -0.58 + hgt(t, 2) + 0.24, 0.48];
  });
  bars.cloud.push(...tube(ribbon, 0.007, k(0.07), r), ...sphere(0.05, k(0.05), r, ribbon[39]));
  bars.solid.wires.push(ribbon);

  // 05 — floating document layers, their routes narrowing into one path
  const docs = mk();
  for (let i = 0; i < 4; i++) {
    const c: V3 = [-0.3 + i * 0.2, 0.74 - i * 0.26, -0.3 + i * 0.2];
    slab(c, 0.46, 0.008, 0.33, k(0.64 / 4), r, docs);
    for (let l = 0; l < 3; l++) docs.solid.wires.push([[c[0] - 0.33, c[1] + 0.012, c[2] - 0.17 + l * 0.16], [c[0] + (l === 2 ? 0.02 : 0.32), c[1] + 0.012, c[2] - 0.17 + l * 0.16]]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p: V3[] = Array.from({ length: 26 }, (_, j) => {
      const t = j / 25, rad = 0.42 * (1 - t) ** 1.7 + 0.012;
      return [0.14 + Math.cos(a + t * 1.5) * rad, -0.2 - t * 0.62, 0.1 + Math.sin(a + t * 1.5) * rad];
    });
    docs.cloud.push(...tube(p, 0.005, k(0.29 / 8), r));
    docs.solid.wires.push(p);
  }
  docs.cloud.push(...sphere(0.07, k(0.07), r, [0.14, -0.9, 0.1]));

  return { start: fit(scatter(n, r, 1.7, 1.1, 1), n, r), list: [net, tickets, flow, bars, docs].map((f) => ({ cloud: fit(f.cloud, n, r), solid: f.solid })) };
}

/** how each form likes to be seen: [yaw, pitch, scale] */
const VIEW: [number, number, number][] = [[-0.3, 0.12, 1], [-0.42, 0.1, 0.98], [-0.35, 0.22, 0.92], [-0.55, 0.36, 1], [-0.5, 0.42, 0.98]];

export default function WorkForms({ api, rtl }: { api: Ref<FormsApi>; rtl: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ u: number; presence: number; R: PointRenderer | null; F: Cloud[]; solids: Solid[]; idle: number }>({ u: 0, presence: 0, R: null, F: [], solids: [], idle: 0 });

  const draw = () => {
    const s = st.current;
    if (!s.R || !s.F.length) return;
    const n = s.F.length - 1;
    const mobile = window.innerWidth < 900;
    // the change from form i−1 to form i happens around u = i, half before and half after
    const i = Math.min(n - 1, Math.max(0, Math.floor(s.u + 0.34)));
    const k = smooth(i - 0.34, i + 0.2, s.u);
    const a = VIEW[Math.max(0, i - 1)], b = VIEW[i];
    const m = (x: number) => a[x] + (b[x] - a[x]) * k;
    const local = s.u - i;
    const yaw = (m(0) + local * 0.36 + Math.sin(s.idle) * 0.04) * (rtl ? -1 : 1);
    const scale = Math.min(s.R.w * (mobile ? 0.34 : 0.212), s.R.h * (mobile ? (s.R.h < 720 ? 0.19 : 0.25) : 0.42)) * m(2);
    s.R.draw(s.F[i], s.F[i + 1], k, {
      yaw, pitch: m(1), scale,
      cx: s.R.w * (mobile ? 0.5 : rtl ? 0.3 : 0.7), cy: s.R.h * (mobile ? (s.R.h < 720 ? 0.265 : 0.33) : 0.52),
      alpha: s.presence * (mobile ? 0.8 : 0.92),
    });
    // the clean geometry belongs to a finished form: the old one lets go first, the new one arrives last
    if (i > 0) s.R.solid(s.solids[i - 1], 1 - smooth(0, 0.16, k));
    s.R.solid(s.solids[i], smooth(0.8, 1, k));
  };

  useImperativeHandle(api, () => ({
    set: (u, presence) => {
      st.current.u = u;
      st.current.presence = presence;
      draw();
    },
  }));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const s = st.current;
    const mobile = window.innerWidth < 900;
    const n = mobile ? 1000 : 1900;
    const cancel = whenNear(c, () => {
      s.R = new PointRenderer(c, n, 13);
      const made = forms(n);
      s.F = [made.start, ...made.list.map((f) => f.cloud)];
      s.solids = made.list.map((f) => f.solid);
      size();
    });
    const size = () => {
      s.R?.resize();
      draw();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, on = false, last = 0;
    const loop = (now: number) => {
      s.idle += last ? Math.min(0.05, (now - last) / 1000) * 0.35 : 0;
      last = now;
      if (s.presence > 0.01) draw();
      raf = on ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting && !reduced;
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(c);
    return () => {
      cancel();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className="wkx-canvas" aria-hidden="true" />;
}
