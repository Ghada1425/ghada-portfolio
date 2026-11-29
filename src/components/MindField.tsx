import { useEffect, useRef } from 'react';
import { world } from '../world/store';

/**
 * THE INTELLIGENT NETWORK — the atmosphere behind the name.
 *
 * A few dozen fine nodes live in 3D space. Each drifts on its own slow, low-frequency path, so the
 * network is always gently reorganising: a connection exists only while two nodes are near each
 * other, and it fades in and out with their distance (never pops). On arrival the nodes appear first,
 * then the connections form. A slow camera orbit, a breath of pointer parallax and the scroll
 * position give real depth. Scrolling gathers every node into one flowing line that leads into the
 * curved sentence. Thin translucent lines, minimal nodes, very little light; the name stays clear.
 */
export type MindDrive = { p: number };

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

type Node = { x: number; y: number; z: number; ax: number; ay: number; az: number; fx: number; fy: number; fz: number; ph: number; delay: number; lit: boolean; deep: boolean };

function makeNodes(n: number, mobile: boolean): Node[] {
  const r = rng(41);
  const deepCount = mobile ? 8 : 16;
  const sx = mobile ? 0.95 : 1.8, sy = mobile ? 1.45 : 0.98;
  const out: Node[] = [];
  while (out.length < n) {
    const x = (r() * 2 - 1) * sx, y = (r() * 2 - 1) * sy, z = (r() * 2 - 1) * 0.95;
    // keep the very centre (the name) open
    if (Math.hypot(x / (sx * 0.5), y / (sy * 0.34)) < 1) continue;
    out.push({
      x, y, z,
      ax: 0.05 + r() * 0.09, ay: 0.04 + r() * 0.08, az: 0.05 + r() * 0.12,
      fx: 0.05 + r() * 0.07, fy: 0.04 + r() * 0.06, fz: 0.03 + r() * 0.06,
      ph: r() * Math.PI * 2,
      delay: r(),
      lit: r() < 0.12,
      deep: false,
    });
  }
  // a second, deeper layer: smaller and fainter, it fills in as the visitor begins to scroll
  for (let i = 0; i < deepCount; i++) {
    out.push({
      x: (r() * 2 - 1) * sx * 1.25, y: (r() * 2 - 1) * sy * 1.15, z: 1.2 + r() * 0.9,
      ax: 0.06 + r() * 0.08, ay: 0.05 + r() * 0.07, az: 0.04 + r() * 0.06,
      fx: 0.03 + r() * 0.05, fy: 0.03 + r() * 0.05, fz: 0.02 + r() * 0.04,
      ph: r() * Math.PI * 2,
      delay: r(),
      lit: false,
      deep: true,
    });
  }
  return out;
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
    let nodes = makeNodes(mobile ? 24 : 42, mobile);
    let w = 0, h = 0, dpr = 1;
    const P: { x: number; y: number; z: number; px: number; py: number; s: number; m: number }[] = [];

    const fit = () => {
      const b = canvas.getBoundingClientRect();
      const m = window.innerWidth < 700;
      if (m !== mobile) {
        mobile = m;
        nodes = makeNodes(mobile ? 24 : 42, mobile);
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

    const draw = (time: number) => {
      if (!w) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const p = clamp(drive.p);
      // the journey: first the structure grows richer (deeper layer, longer reach), then it gathers into a line
      const rich = smooth(0, 0.3, p);
      const conv = ease(smooth(0.3, 0.85, p));
      const appear = smooth(0.2, 1.8, time);
      const connect = smooth(1.2, 4.2, time);
      // camera: slow orbit + scroll-driven turn + a breath of pointer parallax
      const yaw = Math.sin(time * 0.045) * 0.28 + p * 0.55 + (mobile ? 0 : world.pointer.x * 0.07);
      const pitch = -0.1 + Math.sin(time * 0.035) * 0.06 + (mobile ? 0 : world.pointer.y * 0.05);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const S = mobile ? Math.min(w / 2.05, h / 3.1) : Math.min(w / 3.7, h / 2.1);
      const ox = w / 2, oy = h * 0.47;
      const nameRX = mobile ? w * 0.46 : Math.min(w * 0.28, 500);
      const nameRY = mobile ? h * 0.15 : h * 0.19;
      const n = nodes.length;

      P.length = 0;
      for (let i = 0; i < n; i++) {
        const q = nodes[i];
        let x = q.x + Math.sin(time * q.fx + q.ph) * q.ax;
        let y = q.y + Math.cos(time * q.fy + q.ph * 1.3) * q.ay;
        let z = q.z + Math.sin(time * q.fz + q.ph * 0.7) * q.az;
        if (conv > 0) {
          const u = i / (n - 1);
          const c = ease(clamp((conv - q.delay * 0.25) / 0.75));
          x += (-1.95 + u * 3.9 - x) * c;
          y += (0.36 + Math.sin(u * Math.PI * 2.2 - time * 0.3) * 0.07 - y) * c;
          z += (0 - z) * c;
        }
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const s = 3.4 / (3.4 + z2);
        const px = ox + x1 * S * s, py = oy + y1 * S * s;
        const d = Math.hypot((px - ox) / nameRX, (py - oy) / nameRY);
        const band = Math.abs(py - h * (mobile ? 0.6 : 0.62)) / (h * 0.06);
        const depth = clamp((1.3 - z2) / 2.6);
        const layer = q.deep ? 0.25 + 0.55 * rich : 1;
        const m = (0.15 + 0.85 * smooth(0.65, 1.25, d)) * (0.45 + 0.55 * smooth(0.4, 1.1, band)) * (0.35 + 0.65 * depth) * layer;
        P.push({ x, y, z, px, py, s, m });
      }

      // connections: present only while two nodes are close; strength follows distance (no popping)
      const near = (mobile ? 0.55 : 0.5) + rich * 0.08, far = (mobile ? 0.95 : 0.85) + rich * 0.2;
      g.lineWidth = 0.6;
      g.strokeStyle = '#efe2cf';
      for (let i = 0; i < n; i++) {
        const a = P[i];
        for (let j = i + 1; j < n; j++) {
          const b = P[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.8);
          if (dist > far) continue;
          const strength = 1 - smooth(near, far, dist);
          const reveal = clamp((connect - Math.min(nodes[i].delay, nodes[j].delay) * 0.5) / 0.5);
          // keep the name clear: a link whose middle passes behind the title is dimmed
          const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2;
          const behind = 0.15 + 0.85 * smooth(0.7, 1.2, Math.hypot((mx - ox) / nameRX, (my - oy) / nameRY));
          // while gathering, the web dissolves so only the single line remains
          const alpha = 0.2 * strength * reveal * Math.min(a.m, b.m) * appear * behind * (1 - smooth(0, 0.35, conv));
          if (alpha < 0.004) continue;
          g.globalAlpha = alpha;
          g.beginPath();
          g.moveTo(a.px, a.py);
          // the line draws itself from one end while the network first connects
          g.lineTo(a.px + (b.px - a.px) * reveal, a.py + (b.py - a.py) * reveal);
          g.stroke();
        }
      }

      // the hand-over line
      if (conv > 0.02) {
        g.globalAlpha = 0.32 * conv;
        g.strokeStyle = '#e9cfa8';
        g.lineWidth = 0.9;
        g.beginPath();
        P.forEach((c, i) => (i ? g.lineTo(c.px, c.py) : g.moveTo(c.px, c.py)));
        g.stroke();
      }

      // nodes: small and quiet; a few carry the faintest champagne warmth
      for (let i = 0; i < n; i++) {
        const c = P[i], q = nodes[i];
        const on = smooth(q.delay * 1.2, q.delay * 1.2 + 0.8, time) * appear;
        if (on <= 0) continue;
        const rad = (q.lit ? 1.5 : 1.05) * (0.8 + c.s * 0.35);
        g.globalAlpha = on * c.m * (q.lit ? 0.9 : 0.62);
        g.fillStyle = q.lit ? '#f1dcbb' : '#dccbb6';
        g.beginPath();
        g.arc(c.px, c.py, rad, 0, Math.PI * 2);
        g.fill();
        if (q.lit) {
          // a whisper of light, not a glow bulb
          g.globalAlpha = on * c.m * 0.08 * (0.7 + 0.3 * Math.sin(time * 0.8 + q.ph));
          g.beginPath();
          g.arc(c.px, c.py, rad * 5, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    };

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const frame = (now: number) => {
      raf = 0;
      draw(reduced ? 8 : (now - start) / 1000);
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    if (reduced) draw(8);
    else raf = requestAnimationFrame(frame);
    const onScroll = () => reduced && draw(8);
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
