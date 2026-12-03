import { useEffect, useRef } from 'react';
import { world } from '../world/store';

/**
 * THE HERO NETWORK — one neural network, and nothing else.
 *
 * Neurons belong to layers; data enters on one side, passes from layer to layer and narrows into an answer.
 * On its own the network is always at work: neurons drift, links reach for a neuron in the next layer, hold for a
 * while or let go, and now and then a signal crosses from input to output.
 * Scroll (drive.p 0→1) is learning: more neurons join (each one parts from a neighbour), more links stay, and the
 * loose field settles into ordered layers. It is one continuous change and runs backwards the same way.
 *
 * On wide screens data travels in the reading direction; on phones it travels down the screen.
 */
export type MindDrive = { p: number };

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

type Neuron = {
  layer: number;
  home: [number, number, number]; // its place in the finished network: along, across, depth
  loose: [number, number, number]; // how far from home it starts
  parent: number; // the neighbour it parts from when it joins (-1: there from the beginning)
  joins: number; // the moment of learning at which it joins
  ph: number;
  speed: number;
  size: number;
};
type Link = { a: number; b: number; keeps: number; weight: number; ph: number; period: number; tries: boolean };

function build(mobile: boolean) {
  const r = rng(29);
  // an input layer, a wide middle, a few outputs
  const counts = mobile ? [4, 6, 7, 7, 6, 5, 4] : [6, 9, 11, 12, 11, 8, 5];
  const across = mobile ? [0.66, 0.84, 0.9, 0.9, 0.84, 0.8, 0.7] : [0.68, 0.84, 0.92, 0.94, 0.9, 0.78, 0.58];
  const L = counts.length, half = mobile ? 1.46 : 1.74, gap = (half * 2) / (L - 1);
  const N: Neuron[] = [], layers: number[][] = [];
  counts.forEach((c, l) => {
    const ids: number[] = [];
    for (let i = 0; i < c; i++) {
      const first = i === 0 || i === c - 1 || (i + l) % 4 !== 1; // most are there from the beginning, the outer ones always
      N.push({
        layer: l,
        // a clear column, staggered in depth so it reads as a sheet of neurons seen slightly from the side
        home: [-half + l * gap, ((i + 0.5) / c - 0.5) * 2 * across[l], (((i * 2 + l) % 3) - 1) * (mobile ? 0.17 : 0.26) + (r() - 0.5) * 0.1],
        loose: [(r() - 0.5) * gap * (mobile ? (l === L - 1 ? 0.08 : 0.22) : 0.34), (r() - 0.5) * 0.14, (r() - 0.5) * 0.24],
        parent: -1,
        joins: first ? 0 : 0.06 + r() * 0.6,
        ph: r() * 6.283,
        speed: 0.12 + r() * 0.1,
        size: 0.78 + r() * 0.44,
      });
      ids.push(N.length - 1);
    }
    layers.push(ids);
  });
  const far = (a: Neuron, b: Neuron) => Math.hypot(a.home[1] / across[a.layer] - b.home[1] / across[b.layer], (a.home[2] - b.home[2]) * 0.25);
  N.forEach((n) => {
    if (!n.joins) return;
    let bd = 9;
    layers[n.layer].forEach((j) => {
      const d = far(n, N[j]);
      if (!N[j].joins && d < bd) {
        bd = d;
        n.parent = j;
      }
    });
  });
  // every neuron speaks to its nearest few in the next layer, and everyone is listened to
  const links: Link[] = [];
  const join = (a: number, b: number, k: number) => {
    if (links.some((q) => q.a === a && q.b === b)) return;
    links.push({ a, b, keeps: clamp((N[a].joins || N[b].joins ? 0.3 : 0.1) + r() * 0.34 + k * 0.13), weight: 0.45 + r() * 0.55, ph: r(), period: 8 + r() * 7, tries: r() < 0.7 });
  };
  for (let l = 0; l < L - 1; l++) {
    layers[l].forEach((a) => {
      const near = layers[l + 1].map((b) => [far(N[a], N[b]) + r() * 0.3, b]).sort((x, y) => x[0] - y[0]);
      near.slice(0, l > L - 4 ? 3 : 4).forEach(([, b], k) => join(a, b, k));
    });
    layers[l + 1].forEach((b) => {
      const near = layers[l].map((a) => [far(N[a], N[b]), a]).sort((x, y) => x[0] - y[0]);
      join(near[0][1], b, 0);
    });
  }
  return { N, links, L };
}

/** a neuron as a small matte sphere, lit from above: depth without any glow */
function sphere(light: string, body: string, shade: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(24, 20, 1, 32, 32, 31);
  gr.addColorStop(0, light);
  gr.addColorStop(0.45, body);
  gr.addColorStop(1, shade);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(32, 32, 30, 0, 6.2832);
  g.fill();
  return c;
}

const BUCKETS = 10;

export default function MindField({ drive, rtl }: { drive: MindDrive; rtl: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rest = sphere('#dcc6a6', '#a88d6e', '#584638'), lit = sphere('#fffaf2', '#eed9bc', '#a98a69');
    let mobile = window.innerWidth < 700;
    let D = build(mobile);
    let w = 0, h = 0, dpr = 1;
    const alloc = () => {
      const n = D.N.length;
      return { X: new Float32Array(n), Y: new Float32Array(n), S: new Float32Array(n), V: new Float32Array(n), P: new Float32Array(n * 3), order: Array.from({ length: n }, (_, k) => k) };
    };
    let B = alloc();

    const fitSize = () => {
      const b = canvas.getBoundingClientRect();
      const m = window.innerWidth < 700;
      if (m !== mobile) {
        mobile = m;
        D = build(mobile);
        B = alloc();
      }
      dpr = Math.min(mobile ? 1.75 : 2, window.devicePixelRatio || 1);
      w = b.width;
      h = b.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    fitSize();
    const ro = new ResizeObserver(() => {
      fitSize();
      if (reduced) draw(14);
    });
    ro.observe(canvas);

    function draw(time: number) {
      if (!g || !w) return;
      const { X, Y, S, V, P } = B;
      const { N, links, L } = D;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      const learn = clamp(drive.p); // how much has been learned
      const loose = 1 - ease(clamp(learn / 0.92)); // how far the field still is from its layers
      const born = smooth(0.1, 2.6, time), wired = smooth(0.8, 4.2, time);

      // a slow, small turn gives the depth away
      const yaw = (mobile ? 0.16 : 0.15) * (rtl && !mobile ? -1 : 1) + Math.sin(time * 0.1) * 0.06 + (mobile ? 0 : world.pointer.x * 0.04);
      const tilt = (mobile ? 0.04 : 0.1) + Math.sin(time * 0.07 + 1) * 0.035 + (mobile ? 0 : world.pointer.y * 0.025);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(tilt), sp = Math.sin(tilt);
      const K = mobile ? Math.min(w / 2.06, h / 4) : Math.min(w / 4.2, h / 2.16);
      const stretch = mobile ? h / 4.15 / K : Math.min(1.35, w / 4.2 / K); // the flow always spans the screen
      const ox = w / 2, oy = h * 0.53, flip = rtl && !mobile ? -1 : 1;

      for (let i = 0; i < N.length; i++) {
        const n = N[i];
        const here = n.joins ? ease(clamp((learn - n.joins) / 0.2)) : 1;
        const from = n.parent >= 0 ? N[n.parent] : n;
        // joining = parting from a neighbour
        const at = (k: 0 | 1 | 2) => {
          const a = from.home[k] + from.loose[k] * loose;
          return a + (n.home[k] + n.loose[k] * loose - a) * here;
        };
        const sway = 0.045 * (0.35 + 0.65 * loose);
        const flow = at(0) + Math.sin(time * n.speed + n.ph) * sway;
        const side = at(1) + Math.cos(time * n.speed * 0.86 + n.ph * 1.7) * sway;
        const deep = at(2) + Math.sin(time * n.speed * 0.7 + n.ph * 2.3) * sway * 1.4;
        P[i * 3] = flow;
        P[i * 3 + 1] = side;
        P[i * 3 + 2] = deep;
        const x = mobile ? side : flow * flip * stretch, y = mobile ? -flow * stretch : side;
        const x1 = x * cy - deep * sy, z1 = x * sy + deep * cy;
        const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const s = 4.6 / (4.6 - z2);
        X[i] = ox + x1 * K * s;
        Y[i] = oy - y1 * K * s;
        S[i] = s;
        const turn = (n.layer / L) * 0.5; // the first layer appears first
        V[i] = here * smooth(turn, turn + 0.5, born) * (0.5 + 0.5 * smooth(-0.45, 0.25, deep + z2 * 0.2));
      }

      // the signal: a soft front that crosses the layers; two are on their way at any time
      const waves = [0, 0.5].map((o) => {
        const t = time / 8.5 + o;
        return { front: (t % 1) * (L + 1.6) - 0.8, n: Math.floor(t) };
      });
      const share = 0.4 + 0.25 * learn;
      const active = (i: number) => {
        let m = 0;
        for (const q of waves) if (hash(i, q.n) < share) m = Math.max(m, 1 - smooth(0.05, 0.85, Math.abs(q.front - N[i].layer)));
        return m * wired;
      };

      const bins: number[][] = Array.from({ length: BUCKETS }, () => []);
      const sparks: [number, number, number, number][] = [];
      links.forEach((q, e) => {
        const { a, b } = q, vis = Math.min(V[a], V[b]);
        if (vis < 0.03) return;
        // learned links stay; the others keep trying: reach out, hold a moment, let go
        const kept = smooth(q.keeps, q.keeps + 0.16, 0.58 + learn * 0.56);
        let reach = kept, hold = kept;
        if (kept < 1 && q.tries) {
          const u = (time / q.period + q.ph) % 1;
          const on = 0.85 * smooth(0, 0.07, u) * (1 - smooth(0.6, 0.86, u));
          if (on > hold) {
            hold = on;
            reach = Math.max(kept, ease(clamp(u / 0.34)));
          }
        }
        if (hold < 0.02) return;
        const len = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
        const s = vis * hold * wired * q.weight * (1 - 0.5 * smooth(0.85, 1.3, len));
        if (s < 0.015) return;
        bins[Math.min(BUCKETS - 1, Math.floor(s * BUCKETS))].push(a, b, reach);
        // a signal only uses a link that is really connected
        if (hold > 0.7 && reach > 0.98) for (const k of waves) {
          const t = k.front - N[a].layer;
          if (t > 0 && t < 1 && hash(a, k.n) < share && hash(e + 7, k.n) < 0.5) sparks.push([a, b, ease(t), Math.sin(t * Math.PI) * vis * hold * wired]);
        }
      });
      // a link leaves one layer and enters the next along the direction of the data: the part of it from t0 to t1
      const curve = (a: number, b: number, t0: number, t1: number) => {
        const x0 = X[a], y0 = Y[a], x3 = X[b], y3 = Y[b], k = 0.42;
        const x1 = mobile ? x0 : x0 + (x3 - x0) * k, y1 = mobile ? y0 + (y3 - y0) * k : y0;
        const x2 = mobile ? x3 : x3 - (x3 - x0) * k, y2 = mobile ? y3 - (y3 - y0) * k : y3;
        const at = (u: number, v: number, w2: number, p0: number, p1: number, p2: number, p3: number) => {
          // the polar form of a cubic: gives the control points of any part of it
          const m = (q0: number, q1: number, t: number) => q0 + (q1 - q0) * t;
          const c0 = m(p0, p1, u), c1 = m(p1, p2, u), c2 = m(p2, p3, u);
          return m(m(c0, c1, v), m(c1, c2, v), w2);
        };
        const X4 = (u: number, v: number, z: number) => at(u, v, z, x0, x1, x2, x3), Y4 = (u: number, v: number, z: number) => at(u, v, z, y0, y1, y2, y3);
        g.moveTo(X4(t0, t0, t0), Y4(t0, t0, t0));
        g.bezierCurveTo(X4(t0, t0, t1), Y4(t0, t0, t1), X4(t0, t1, t1), Y4(t0, t1, t1), X4(t1, t1, t1), Y4(t1, t1, t1));
      };
      g.lineCap = 'round';
      g.strokeStyle = '#dcc7ad';
      g.lineWidth = mobile ? 0.8 : 0.9;
      bins.forEach((l, i) => {
        if (!l.length) return;
        g.globalAlpha = ((i + 0.7) / BUCKETS) * (0.86 - 0.32 * learn);
        g.beginPath();
        for (let e = 0; e < l.length; e += 3) curve(l[e], l[e + 1], 0, l[e + 2]);
        g.stroke();
      });
      // signals: a short brighter stretch of the link itself
      g.strokeStyle = '#f0dcc0';
      g.lineWidth = mobile ? 1.15 : 1.3;
      for (const [a, b, t, m] of sparks) {
        const t0 = Math.max(0, t - 0.3), t1 = Math.min(1, t + 0.06);
        g.globalAlpha = m * 0.6;
        g.beginPath();
        curve(a, b, t0, t1);
        g.stroke();
      }
      // neurons, the far ones first
      const size = mobile ? 3.5 : Math.min(5.6, Math.max(4.2, w / 300));
      for (const i of B.order.sort((a, b) => S[a] - S[b])) {
        if (V[i] < 0.02) continue;
        const f = active(i), rad = size * N[i].size * S[i] ** 2.6 * (1 + f * 0.12);
        // a solid body: links end at its surface instead of crossing it
        g.globalAlpha = Math.min(1, V[i] * 1.6);
        g.fillStyle = '#241c18';
        g.beginPath();
        g.arc(X[i], Y[i], rad + 1.6, 0, 6.2832);
        g.fill();
        g.globalAlpha = V[i];
        g.drawImage(rest, X[i] - rad, Y[i] - rad, rad * 2, rad * 2);
        if (f > 0.02) {
          g.globalAlpha = V[i] * f;
          g.drawImage(lit, X[i] - rad, Y[i] - rad, rad * 2, rad * 2);
        }
      }

      // the words come first: the network thins out softly behind the name, and a little along the sentence
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = 1;
      g.save();
      g.translate(w / 2, h * (mobile ? 0.43 : 0.36));
      g.scale(mobile ? w * 0.66 : Math.min(w * 0.31, 470), h * (mobile ? 0.185 : 0.27));
      const quiet = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      [[0, 0.9], [0.5, 0.83], [0.75, 0.45], [1, 0]].forEach(([s, k]) => quiet.addColorStop(s, `rgba(0,0,0,${k})`));
      g.fillStyle = quiet;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
      const reading = 1 - smooth(0.6, 0.74, learn), band = h * (mobile ? 0.6 : 0.665), bh = h * (mobile ? 0.07 : 0.11);
      if (reading > 0.01) {
        const gr = g.createLinearGradient(0, band - bh, 0, band + bh);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.5, `rgba(0,0,0,${(mobile ? 0.66 : 0.5) * reading})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, band - bh, w, bh * 2);
      }
      g.globalCompositeOperation = 'source-over';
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
    const still = () => reduced && draw(14);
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
  }, [drive, rtl]);

  return <canvas ref={ref} className="mind" aria-hidden="true" />;
}
