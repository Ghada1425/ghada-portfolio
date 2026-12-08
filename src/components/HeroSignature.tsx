import { useEffect, useRef } from 'react';
import { SIGNATURE_LATIN } from '../content';

/**
 * The hero's signature, signed as if with a pen.
 *
 * The script is rendered once off screen and thinned to its centre line. Ink then flows along that line in writing
 * order: word by word from the left, at a steady pen speed, the pen lifting briefly between strokes, the dots of the
 * i's added last. Each point of the line uncovers the ink around it to the stroke's own width, so the letters fill
 * exactly as a nib would lay them down. Reduced motion shows the finished signature.
 */

const FONT = '"Mrs Saint Delafield"';
// the signature's own box, in the units the old SVG used: 640 × 210, baseline at 148, centred
const BOX_W = 640;
const BOX_H = 210;
// the canvas reaches past that box, so flourishes above and below are never cut
const PAD_X = 40;
const PAD_Y = 70;
const CW = BOX_W + PAD_X * 2;
const CH = BOX_H + PAD_Y * 2;
const SIZE = 118;
const BASE = 148 + PAD_Y;
const INK = '#C9B5A3';
const WORK = 2; // analysis resolution, per unit

type Dot = { x: number; y: number; r: number; t: number };

/** thin a binary image to a one-pixel centre line (Zhang–Suen); the image has a blank border */
function thin(img: Uint8Array, w: number, h: number) {
  let live: number[] = [];
  for (let i = 0; i < w * h; i++) if (img[i]) live.push(i);
  const kill: number[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      kill.length = 0;
      for (const i of live) {
        if (!img[i]) continue;
        const p2 = img[i - w], p3 = img[i - w + 1], p4 = img[i + 1], p5 = img[i + w + 1];
        const p6 = img[i + w], p7 = img[i + w - 1], p8 = img[i - 1], p9 = img[i - w - 1];
        const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (b < 2 || b > 6) continue;
        const a = (!p2 && p3 ? 1 : 0) + (!p3 && p4 ? 1 : 0) + (!p4 && p5 ? 1 : 0) + (!p5 && p6 ? 1 : 0) + (!p6 && p7 ? 1 : 0) + (!p7 && p8 ? 1 : 0) + (!p8 && p9 ? 1 : 0) + (!p9 && p2 ? 1 : 0);
        if (a !== 1) continue;
        if (pass === 0 ? p2 * p4 * p6 || p4 * p6 * p8 : p2 * p4 * p8 || p2 * p6 * p8) continue;
        kill.push(i);
      }
      if (kill.length) changed = true;
      for (const i of kill) img[i] = 0;
    }
    live = live.filter((i) => img[i]);
  }
}

/** distance from each ink pixel to the nearest blank one (chamfer 3-4, in pixels) */
function distance(ink: Uint8Array, w: number, h: number) {
  const d = new Float32Array(w * h);
  const BIG = 1e6;
  for (let i = 0; i < w * h; i++) d[i] = ink[i] ? BIG : 0;
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], get(x - 1, y) + 1, get(x, y - 1) + 1, get(x - 1, y - 1) + 1.414, get(x + 1, y - 1) + 1.414);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], get(x + 1, y) + 1, get(x, y + 1) + 1, get(x + 1, y + 1) + 1.414, get(x - 1, y + 1) + 1.414);
    }
  return d;
}

/** the pen's path: every centre-line point, with its stroke radius and the moment the pen reaches it */
function trace(text: string): { dots: Dot[]; total: number } {
  const fw = CW * WORK, fh = CH * WORK;
  const c = document.createElement('canvas');
  c.width = fw;
  c.height = fh;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.scale(WORK, WORK);
  g.font = `${SIZE}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#000';
  g.fillText(text, CW / 2, BASE);
  const px = g.getImageData(0, 0, fw, fh).data;
  // work only on the ink's own box, with a blank border
  let x0 = fw, y0 = fh, x1 = 0, y1 = 0;
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++)
      if (px[(y * fw + x) * 4 + 3] > 70) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < x0) return { dots: [], total: 0 };
  const ox = x0 - 2, oy = y0 - 2, w = x1 - x0 + 5, h = y1 - y0 + 5;
  const ink = new Uint8Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) ink[y * w + x] = px[((y + oy) * fw + x + ox) * 4 + 3] > 70 ? 1 : 0;
  const dist = distance(ink, w, h);
  const line = ink.slice();
  thin(line, w, h);

  // the centre line in pieces the pen draws without lifting
  const seen = new Int32Array(w * h).fill(-1);
  const pieces: { pts: number[]; steps: number[]; minX: number; len: number }[] = [];
  const N8 = [-1, 0, 1];
  for (let s = 0; s < w * h; s++) {
    if (!line[s] || seen[s] >= 0) continue;
    // gather the piece, then start the pen at its leftmost point
    const all: number[] = [s];
    seen[s] = pieces.length;
    for (let k = 0; k < all.length; k++) {
      const x = all[k] % w, y = (all[k] / w) | 0;
      for (const dy of N8)
        for (const dx of N8) {
          const nx = x + dx, ny = y + dy;
          if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h) {
            const n = ny * w + nx;
            if (line[n] && seen[n] < 0) {
              seen[n] = pieces.length;
              all.push(n);
            }
          }
        }
    }
    let start = all[0];
    for (const i of all) if (i % w < start % w || (i % w === start % w && i < start)) start = i;
    // walk outwards from there: how far along the stroke each point lies
    const step = new Map<number, number>([[start, 0]]);
    const queue = [start];
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k], x = i % w, y = (i / w) | 0, at = step.get(i)!;
      for (const dy of N8)
        for (const dx of N8) {
          const nx = x + dx, ny = y + dy, n = ny * w + nx;
          if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h && line[n] && !step.has(n)) {
            step.set(n, at + (dx && dy ? 1.414 : 1));
            queue.push(n);
          }
        }
    }
    const pts = [...step.keys()];
    pieces.push({ pts, steps: pts.map((i) => step.get(i)!), minX: start % w, len: Math.max(...pts.map((i) => step.get(i)!)) });
  }

  // words first, left to right; the small marks (the i's dots) once the words are written
  const small = (P: (typeof pieces)[number]) => P.pts.length < 14 * WORK;
  const order = [...pieces.filter((P) => !small(P)).sort((a, b) => a.minX - b.minX), ...pieces.filter(small).sort((a, b) => a.minX - b.minX)];
  const SPEED = 520 * WORK; // centre-line pixels a second
  const LIFT = 0.12; // the pen lifting between strokes
  const dots: Dot[] = [];
  let clock = 0;
  for (const P of order) {
    const dur = Math.max(0.06, P.len / SPEED);
    P.pts.forEach((i, k) => {
      // a nib starts a stroke a touch slower, then flows
      const u = P.len ? P.steps[k] / P.len : 1;
      const eased = u < 0.12 ? (u * u) / 0.24 : u - 0.06;
      dots.push({ x: ((i % w) + ox) / WORK, y: (((i / w) | 0) + oy) / WORK, r: (dist[i] + 1.4) / WORK, t: clock + (eased / 0.94) * dur });
    });
    clock += dur + LIFT;
  }
  dots.sort((a, b) => a.t - b.t);
  return { dots, total: clock - LIFT };
}

export default function HeroSignature({ text = SIGNATURE_LATIN, className = '', delay = 2.3 }: { text?: string; className?: string; delay?: number }) {
  const host = useRef<HTMLSpanElement>(null);
  const view = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current, cv = view.current;
    if (!el || !cv) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true, raf = 0, began = 0, shown = 0;
    let path: { dots: Dot[]; total: number } | null = null;
    const inkLayer = document.createElement('canvas');
    const maskLayer = document.createElement('canvas');
    let scale = 1;

    const size = () => {
      const r = el.getBoundingClientRect();
      if (!r.width) return false;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      scale = (r.width / BOX_W) * dpr;
      const W = Math.ceil(CW * scale), H = Math.ceil(CH * scale);
      for (const c of [cv, inkLayer, maskLayer]) {
        c.width = W;
        c.height = H;
      }
      const g = inkLayer.getContext('2d')!;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.font = `${SIZE}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillStyle = INK;
      g.fillText(text, CW / 2, BASE);
      // the mask is rebuilt up to where the pen has reached
      const m = maskLayer.getContext('2d')!;
      m.setTransform(scale, 0, 0, scale, 0, 0);
      shown = 0;
      return true;
    };

    const paint = (all: boolean) => {
      const g = cv.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(inkLayer, 0, 0);
      if (all) return;
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(maskLayer, 0, 0);
      g.globalCompositeOperation = 'source-over';
    };

    const reveal = (upTo: number) => {
      if (!path) return;
      const m = maskLayer.getContext('2d')!;
      m.fillStyle = '#000';
      const { dots } = path;
      while (shown < dots.length && dots[shown].t <= upTo) {
        const d = dots[shown++];
        m.beginPath();
        m.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        m.fill();
      }
    };

    const tick = (now: number) => {
      if (!alive || !path) return;
      const s = (now - began) / 1000;
      if (s < 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      reveal(s);
      const done = shown >= path.dots.length;
      paint(done);
      raf = done ? 0 : requestAnimationFrame(tick);
    };

    const start = () => {
      if (!alive || path) return;
      if (!size()) return;
      try {
        path = trace(text);
      } catch {
        path = { dots: [], total: 0 };
      }
      if (reduced || !path.dots.length) {
        shown = path.dots.length;
        paint(true);
        return;
      }
      began = performance.now() + Math.max(0, delay * 1000 - (performance.now() - mounted));
      raf = requestAnimationFrame(tick);
    };

    const mounted = performance.now();
    const ready = document.fonts?.load ? document.fonts.load(`${SIZE}px ${FONT}`) : Promise.resolve();
    ready.then(start, start);
    const fallback = window.setTimeout(start, 3000);

    const ro = new ResizeObserver(() => {
      if (!path || !size()) return;
      const all = shown >= path.dots.length || reduced;
      if (all) {
        shown = path.dots.length;
        paint(true);
        return;
      }
      // mid-signature: lay the ink written so far again at the new size, and carry on
      const s = (performance.now() - began) / 1000;
      shown = 0;
      reveal(s);
      paint(false);
    });
    ro.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      ro.disconnect();
    };
  }, [text, delay]);

  return (
    <span ref={host} className={`signature hero-sig ${className}`} role="img" aria-label={text} lang="en" dir="ltr">
      <canvas ref={view} aria-hidden="true" />
    </span>
  );
}
