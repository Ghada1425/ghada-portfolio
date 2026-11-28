import { useEffect, useRef } from 'react';
import { world } from '../world/store';

/**
 * THE INTELLIGENT MIND — the atmosphere behind the name.
 *
 * One set of nodes in 3D, re-composed over time into four structures:
 *   awakening  → a few scattered, pulsing points
 *   layers     → a layered neural architecture (AI)
 *   systems    → hubs with satellites joined to each other (connected systems, business logic)
 *   lattice    → a curved data surface (data architecture, analysis)
 * Connections draw themselves, signals travel along them, and the camera drifts very slowly.
 * Scrolling (drive.p 0→1) gathers every node into one flowing thread that hands over to the
 * curved sentence. Canvas 2D, warm ivory on espresso; nodes dim where the name sits.
 */
export type MindDrive = { p: number };

type V3 = [number, number, number];
type Form = { pos: V3[]; edges: [number, number][] };

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function nearestEdges(pos: V3[], filter: (a: number, b: number) => boolean, k: number, maxD: number) {
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  pos.forEach((a, i) => {
    const cand: [number, number][] = [];
    pos.forEach((b, j) => {
      if (i === j || !filter(i, j)) return;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * 0.6);
      if (d < maxD) cand.push([d, j]);
    });
    cand.sort((x, y) => x[0] - y[0]);
    cand.slice(0, k).forEach(([, j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    });
  });
  return edges;
}

function build(N: number): Form[] {
  const r = rng(23);
  // 1 — awakening: a wide, sparse ellipsoid
  const wake: V3[] = Array.from({ length: N }, () => {
    const a = r() * Math.PI * 2, u = r() * 2 - 1, rad = 0.55 + r() * 0.5;
    const s = Math.sqrt(1 - u * u);
    return [Math.cos(a) * s * rad * 1.7, u * rad * 0.85, Math.sin(a) * s * rad];
  });

  // 2 — layers: a neural architecture read left to right
  const L = 6;
  const layer: number[] = [];
  const layers: V3[] = Array.from({ length: N }, (_, i) => {
    const l = i % L;
    layer.push(l);
    const inL = Math.floor(i / L);
    const per = Math.ceil(N / L);
    const y = (inL / Math.max(1, per - 1) - 0.5) * (l === 0 || l === L - 1 ? 1.1 : 1.5);
    return [-1.55 + (l / (L - 1)) * 3.1, y + (r() - 0.5) * 0.06, (r() - 0.5) * 0.9 + Math.sin(l) * 0.2];
  });
  const layerEdges = nearestEdges(layers, (a, b) => layer[b] === layer[a] + 1, 3, 0.95);

  // 3 — systems: five hubs, each with its own orbit of satellites, hubs linked into one system
  const hubs: V3[] = [[-1.2, -0.35, 0.1], [-0.45, 0.45, -0.4], [0.35, -0.5, 0.3], [1.15, 0.3, -0.2], [0.05, 0.05, 0.55]];
  const owner: number[] = [];
  const systems: V3[] = Array.from({ length: N }, (_, i) => {
    const h = i % hubs.length;
    owner.push(h);
    const k = Math.floor(i / hubs.length);
    if (k === 0) return hubs[h];
    const a = k * 2.399 + h;
    const rad = 0.16 + (k % 3) * 0.1;
    return [hubs[h][0] + Math.cos(a) * rad * 1.2, hubs[h][1] + Math.sin(a) * rad, hubs[h][2] + Math.sin(a * 1.7) * 0.18];
  });
  const sysEdges: [number, number][] = [];
  systems.forEach((_, i) => {
    if (i >= hubs.length) sysEdges.push([i, owner[i]]);
  });
  [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4], [0, 2]].forEach(([a, b]) => sysEdges.push([a, b]));
  nearestEdges(systems, (a, b) => owner[a] === owner[b] && a >= hubs.length && b >= hubs.length, 1, 0.3).forEach((e) => sysEdges.push(e));

  // 4 — lattice: a gently curved data surface seen in perspective
  const cols = Math.ceil(Math.sqrt(N * 2.2));
  const rows = Math.ceil(N / cols);
  const lattice: V3[] = Array.from({ length: N }, (_, i) => {
    const c = i % cols, w = Math.floor(i / cols);
    const x = (c / (cols - 1) - 0.5) * 3.3;
    const z = (w / Math.max(1, rows - 1) - 0.5) * 1.8;
    const y = 0.78 + Math.sin(x * 1.3) * 0.14 + Math.cos(z * 2.2) * 0.08 - z * 0.3;
    return [x, y, z];
  });
  const latEdges: [number, number][] = [];
  lattice.forEach((_, i) => {
    if ((i + 1) % cols !== 0 && i + 1 < N) latEdges.push([i, i + 1]);
    if (i + cols < N) latEdges.push([i, i + cols]);
  });

  return [
    { pos: wake, edges: nearestEdges(wake, () => true, 1, 0.5).slice(0, Math.round(N * 0.35)) },
    { pos: layers, edges: layerEdges },
    { pos: systems, edges: sysEdges },
    { pos: lattice, edges: latEdges },
  ];
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

function sprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,244,226,1)');
  grd.addColorStop(0.2, 'rgba(240,214,176,0.55)');
  grd.addColorStop(1, 'rgba(233,207,168,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export default function MindField({ drive }: { drive: MindDrive }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mobile = window.innerWidth < 700;
    let N = mobile ? 54 : 108;
    let forms = build(N);
    const glow = sprite();
    const r = rng(7);
    let delay = Array.from({ length: N }, () => r());
    let phase = Array.from({ length: N }, () => r() * Math.PI * 2);
    let lit = Array.from({ length: N }, () => r() < 0.16);
    let w = 0, h = 0, dpr = 1;
    const P: V3[] = Array.from({ length: N }, () => [0, 0, 0]);
    const S: { x: number; y: number; s: number; m: number }[] = Array.from({ length: N }, () => ({ x: 0, y: 0, s: 1, m: 1 }));
    type Sig = { e: [number, number]; t: number; v: number };
    let sigs: Sig[] = [];

    const fit = () => {
      const b = canvas.getBoundingClientRect();
      const nowMobile = window.innerWidth < 700;
      if (nowMobile !== mobile) {
        mobile = nowMobile;
        N = mobile ? 54 : 108;
        forms = build(N);
        delay = Array.from({ length: N }, () => r());
        phase = Array.from({ length: N }, () => r() * Math.PI * 2);
        lit = Array.from({ length: N }, () => r() < 0.16);
        P.length = 0;
        S.length = 0;
        for (let i = 0; i < N; i++) {
          P.push([0, 0, 0]);
          S.push({ x: 0, y: 0, s: 1, m: 1 });
        }
        sigs = [];
      }
      dpr = Math.min(mobile ? 1.5 : 1.75, window.devicePixelRatio || 1);
      w = b.width;
      h = b.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    // timeline: awakening, connection, then a slow cycle between structures
    const INTRO = 4.2; // s until the first full structure
    const HOLD = 6.5, MOVE = 3.2;
    const cycle = [1, 2, 3];
    const formAt = (time: number) => {
      if (time < INTRO) return { a: 0, b: 1, k: smooth(1.6, INTRO, time) };
      const t = time - INTRO;
      const span = HOLD + MOVE;
      const n = Math.floor(t / span);
      const f = t - n * span;
      const a = cycle[n % cycle.length];
      const b = cycle[(n + 1) % cycle.length];
      return { a, b, k: f < HOLD ? 0 : (f - HOLD) / MOVE };
    };

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    function frame(now: number) {
      raf = 0;
      draw(reduced ? INTRO + 1 : (now - start) / 1000);
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function draw(time: number) {
      if (!g || !w) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const p = clamp(drive.p);
      const conv = ease(smooth(0.05, 0.75, p)); // gather into the thread
      const { a, b, k } = formAt(time);
      const A = forms[a], B = forms[b];
      const awake = smooth(0, 1.4, time); // nodes appear
      // the camera: a slow orbit plus a breath of the pointer
      const yaw = Math.sin(time * 0.06) * 0.32 + (mobile ? 0 : world.pointer.x * 0.08);
      const pitch = -0.12 + Math.sin(time * 0.045) * 0.06 + (mobile ? 0 : world.pointer.y * 0.05);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const sx = mobile ? w / 2.4 : w / 3.5;
      const syy = mobile ? h / 3.2 : h / 2.5;
      const ox = w / 2, oy = h * 0.47;
      // where the name sits: nodes there fade back so the type stays the hero
      const nameRX = mobile ? w * 0.48 : Math.min(w * 0.3, 520);
      const nameRY = mobile ? h * 0.16 : h * 0.2;

      for (let i = 0; i < N; i++) {
        const kk = ease(clamp((k - delay[i] * 0.35) / 0.65));
        const pa = A.pos[i], pb = B.pos[i];
        let x = pa[0] + (pb[0] - pa[0]) * kk;
        let y = pa[1] + (pb[1] - pa[1]) * kk;
        let z = pa[2] + (pb[2] - pa[2]) * kk;
        // organic drift
        x += Math.sin(time * 0.4 + phase[i]) * 0.012;
        y += Math.cos(time * 0.33 + phase[i]) * 0.012;
        // the thread: every node finds its place on one flowing line
        if (conv > 0) {
          const u = i / (N - 1);
          const tx = -1.9 + u * 3.8;
          const ty = 0.36 + Math.sin(u * Math.PI * 2.2 - time * 0.6) * 0.1;
          const c = ease(clamp((conv - delay[i] * 0.3) / 0.7));
          x += (tx - x) * c;
          y += (ty - y) * c;
          z += (0 - z) * c;
        }
        // rotate (yaw, then pitch)
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        P[i][0] = x1;
        P[i][1] = y1;
        P[i][2] = z2;
        const s = 3.2 / (3.2 + z2);
        const X = ox + x1 * sx * s;
        const Y = oy + y1 * syy * s;
        const dx = (X - ox) / nameRX, dy = (Y - oy) / nameRY;
        const inName = Math.hypot(dx, dy);
        S[i].x = X;
        S[i].y = Y;
        S[i].s = s;
        // …and along the band where the curved sentence travels
        const band = Math.abs(Y - h * (mobile ? 0.6 : 0.62)) / (h * 0.06);
        S[i].m = (0.22 + 0.78 * smooth(0.55, 1.15, inName)) * (0.4 + 0.6 * smooth(0.4, 1.1, band)) * (0.35 + 0.65 * smooth(0.55, 1.2, s));
      }

      // connections: outgoing fade, incoming draw themselves from their source node
      const lineAlpha = (1 - conv * 0.85) * 0.2;
      const drawEdges = (edges: [number, number][], amount: number) => {
        if (amount <= 0.001) return;
        for (const [i, j] of edges) {
          const local = clamp((amount - Math.min(delay[i], delay[j]) * 0.4) / 0.6);
          if (local <= 0) continue;
          const A1 = S[i], B1 = S[j];
          const m = Math.min(A1.m, B1.m);
          g.globalAlpha = lineAlpha * m * local;
          g.beginPath();
          g.moveTo(A1.x, A1.y);
          g.lineTo(A1.x + (B1.x - A1.x) * local, A1.y + (B1.y - A1.y) * local);
          g.stroke();
        }
      };
      g.lineWidth = 0.7;
      g.strokeStyle = '#efe2cf';
      const connect = time < INTRO ? smooth(1.2, INTRO, time) : 1;
      if (a === 0) drawEdges(B.edges, connect);
      else {
        drawEdges(A.edges, clamp(1 - k * 1.8));
        drawEdges(B.edges, clamp(k * 1.6 - 0.5));
      }
      // the thread itself
      if (conv > 0.02) {
        g.globalAlpha = 0.35 * conv;
        g.strokeStyle = '#e9cfa8';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < N; i++) (i ? g.lineTo : g.moveTo).call(g, S[i].x, S[i].y);
        g.stroke();
      }

      // signals travelling along the live structure
      const live = a === 0 ? (time > 2.2 ? B.edges : []) : k < 0.5 ? A.edges : B.edges;
      const want = conv > 0.5 ? 0 : mobile ? 7 : 16;
      while (sigs.length < want && live.length) sigs.push({ e: live[Math.floor(r() * live.length)], t: 0, v: 0.35 + r() * 0.4 });
      if (sigs.length > want) sigs.length = want;
      sigs = sigs.filter((sg) => {
        sg.t += sg.v / 60;
        if (sg.t >= 1) return false;
        const A1 = S[sg.e[0]], B1 = S[sg.e[1]];
        if (!A1 || !B1) return false;
        const x = A1.x + (B1.x - A1.x) * sg.t, y = A1.y + (B1.y - A1.y) * sg.t;
        const m = Math.min(A1.m, B1.m) * Math.sin(sg.t * Math.PI);
        g.globalAlpha = 0.9 * m;
        g.drawImage(glow, x - 7, y - 7, 14, 14);
        return true;
      });

      // nodes — depth sorted by size, a few pulse with champagne light
      for (let i = 0; i < N; i++) {
        const st = S[i];
        const appear = smooth(delay[i] * 1.1, delay[i] * 1.1 + 0.6, time) * awake;
        if (appear <= 0) continue;
        const pulse = 0.6 + 0.4 * Math.sin(time * 1.6 + phase[i]);
        const rad = (0.9 + st.s * 1.1) * (lit[i] ? 1.25 : 1);
        g.globalAlpha = appear * st.m * (lit[i] ? 0.95 : 0.6);
        g.fillStyle = lit[i] ? '#f3dfc0' : '#d9c6b0';
        g.beginPath();
        g.arc(st.x, st.y, rad, 0, Math.PI * 2);
        g.fill();
        if (lit[i]) {
          g.globalAlpha = appear * st.m * 0.55 * pulse;
          const gs = 16 + st.s * 10;
          g.drawImage(glow, st.x - gs / 2, st.y - gs / 2, gs, gs);
        }
      }
      g.globalAlpha = 1;
    }

    if (reduced) draw(INTRO + 1);
    else raf = requestAnimationFrame(frame);
    // reduced motion still follows scroll, as a redraw on demand
    const onScroll = () => reduced && draw(INTRO + 1);
    window.addEventListener('scroll', onScroll, { passive: true });
    const onVis = () => {
      if (!document.hidden && visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [drive]);

  return <canvas ref={ref} className="mind" aria-hidden="true" />;
}
