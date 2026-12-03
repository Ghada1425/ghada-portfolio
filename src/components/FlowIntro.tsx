import { useEffect, useRef, useState } from 'react';
import { useStageTimeline } from '../hooks/scroll';

/**
 * CHAPTER CONSTELLATION — the hand-over from the opening into About.
 * The chapter titles appear together as small points of a constellation, joined by fine curves.
 * The glowing orb travels through them with scroll, slows, and settles beside About; the other
 * titles recede and the camera moves in on About. Everything is scrubbed, so it reverses cleanly.
 */
export type Star = { key: string; label: string };

type Pt = [number, number];
// travel order: the orb visits every chapter and finishes at About (the last entry)
const ORDER = ['contact', 'achievements', 'skills', 'projects', 'education', 'experience', 'about'];
const WIDE: Record<string, Pt> = {
  contact: [1060, 260],
  achievements: [860, 110],
  skills: [810, 430],
  projects: [560, 250],
  education: [330, 115],
  experience: [215, 420],
  about: [600, 580],
};
const TALL: Record<string, Pt> = {
  contact: [300, 110],
  achievements: [105, 200],
  skills: [295, 300],
  projects: [105, 395],
  education: [295, 490],
  experience: [105, 585],
  about: [220, 700],
};

/** smooth curve through points (Catmull-Rom → cubic Bézier) */
function through(pts: Pt[]) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** a gentle arc between two points, bowing to one side */
function arc(a: Pt, b: Pt, bow: number) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return `M ${a[0]} ${a[1]} Q ${(mx - (dy / len) * bow).toFixed(1)} ${(my + (dx / len) * bow).toFixed(1)}, ${b[0]} ${b[1]}`;
}

function useTall() {
  const q = '(max-width: 700px)';
  const [tall, setTall] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setTall(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return tall;
}

export default function FlowIntro({ stars, rtl }: { stars: Star[]; rtl: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const lead = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const orb = useRef<SVGGElement>(null);
  const tall = useTall();
  const W = tall ? 400 : 1200;
  const H = tall ? 800 : 700;
  const layout = tall ? TALL : WIDE;
  const at = (k: string): Pt => {
    const [x, y] = layout[k];
    return [rtl ? W - x : x, y];
  };
  const pts = ORDER.map(at);
  const path = through(pts);
  // a few quieter cross-links make it read as a constellation rather than a single route
  const links: [string, string, number][] = [
    ['about', 'projects', 40],
    ['education', 'achievements', -30],
    ['skills', 'about', -50],
    ['experience', 'projects', 30],
    ['contact', 'skills', 40],
  ];
  const aboutAt = at('about');

  const place = (f: number) => {
    const p = lead.current;
    if (!p || !orb.current) return;
    const len = p.getTotalLength();
    const pt = p.getPointAtLength(len * f);
    orb.current.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    if (done.current) done.current.style.strokeDashoffset = String(1 - f);
  };

  useStageTimeline(
    ref,
    (tl, q) => {
      const s = { f: 0 };
      place(0);
      const others = q('.cn-star:not(.cn-about)');
      tl.fromTo(q('.cn-bg'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0)
        .fromTo(q('.cn-route, .cn-link'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.18, stagger: 0.01, ease: 'sine.inOut' }, 0.02)
        .fromTo(q('.cn-star'), { opacity: 0 }, { opacity: 1, duration: 0.08, stagger: 0.012 }, 0.04)
        .fromTo(q('.cn-t'), { y: 10 }, { y: 0, duration: 0.08, stagger: 0.012 }, 0.04)
        .fromTo(q('.cn-node'), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.08, stagger: 0.012 }, 0.04)
        .fromTo(q('.cn-orb'), { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.12)
        // the orb travels the route and slows as it reaches About
        .to(s, { f: 1, duration: 0.5, ease: 'power2.out', onUpdate: () => place(s.f) }, 0.12)
        // the rest of the constellation recedes; About comes forward
        .to(others, { opacity: 0.14, duration: 0.12 }, 0.56)
        .to(q('.cn-node:not(.cn-node-about), .cn-link, .cn-route, .cn-done'), { opacity: 0.12, duration: 0.12 }, 0.56)
        .fromTo(q('.cn-about'), { color: 'rgba(240, 228, 215,0.82)' }, { color: '#f6ead8', duration: 0.1 }, 0.56)
        // the camera moves in on About, then hands over to the chapter
        .to(q('.cn-box'), { scale: tall ? 2 : 2.4, duration: 0.3, ease: 'power2.in' }, 0.66)
        .to(q('.cn-box'), { opacity: 0, duration: 0.12 }, 0.86);
    },
    [tall, rtl],
    { start: 'top top', end: 'bottom bottom' },
  );

  const origin = `${((aboutAt[0] / W) * 100).toFixed(2)}% ${((aboutAt[1] / H) * 100).toFixed(2)}%`;
  return (
    <div className="fi cn" ref={ref} aria-hidden="true">
      <div className="fi-sticky">
        <div className={`cn-box ${tall ? 'cn-tall' : ''}`} style={{ transformOrigin: origin }}>
          <svg className="cn-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
            <defs>
              <radialGradient id="cn-glow">
                <stop offset="0" stopColor="#fff4e2" stopOpacity="1" />
                <stop offset="0.25" stopColor="#d7bb98" stopOpacity="0.26" />
                <stop offset="1" stopColor="#d7bb98" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="cn-bg">
                <stop offset="0" stopColor="#d7bb98" stopOpacity="0.045" />
                <stop offset="1" stopColor="#d7bb98" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse className="cn-bg" cx={W / 2} cy={H / 2} rx={W * 0.55} ry={H * 0.55} fill="url(#cn-bg)" />
            {links.map(([a, b, bow], i) => (
              <path key={i} className="cn-link" pathLength={1} d={arc(at(a), at(b), rtl ? -bow : bow)} />
            ))}
            <path ref={lead} className="cn-route" pathLength={1} d={path} />
            <path ref={done} className="cn-done" pathLength={1} d={path} />
            {ORDER.map((k) => {
              const [x, y] = at(k);
              return <circle key={k} className={`cn-node ${k === 'about' ? 'cn-node-about' : ''}`} cx={x} cy={y} r={k === 'about' ? 5 : 3.6} />;
            })}
            <g className="cn-orb" ref={orb}>
              <circle r={tall ? 24 : 30} fill="url(#cn-glow)" />
              <circle r="4.5" fill="#fff6e8" />
            </g>
          </svg>
          {ORDER.map((k) => {
            const s = stars.find((x) => x.key === k);
            if (!s) return null;
            const [x, y] = at(k);
            const below = y < H * 0.5 ? false : true;
            // on phones the labels sit beside their node, on the outer side, clear of the route
            const side = tall && k !== 'about' ? (x < W / 2 ? 'cn-left' : 'cn-right') : below ? 'cn-below' : 'cn-above';
            return (
              <span
                key={k}
                className={`cn-star ${k === 'about' ? 'cn-about' : ''} ${side}`}
                style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
              >
                <span className="cn-t">{s.label}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
