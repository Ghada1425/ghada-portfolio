import { useRef, type RefObject } from 'react';
import { useStageTimeline } from '../hooks/scroll';
import { PROJECT_SCREENS } from './brand';

/**
 * ONE LIVING THREAD — the line that was the hero's sentence becomes SADA's park path,
 * then straightens into GROW's trunk and branches into its three real experiences.
 * Everything is drawn in SVG (strokes scrubbed by scroll) with small HTML labels on top.
 */

// SADA path and GROW trunk share the same command structure so the thread can morph between them
const THREAD_SADA = 'M 40 400 C 140 330, 230 430, 310 330 S 470 210, 560 130';
const THREAD_GROW = 'M 300 470 C 300 430, 300 380, 300 340 S 300 290, 300 260';

export type SadaLabels = { crowd: string; water: string; care: string; ar: string; assistant: string; team: string };
export type GrowLabels = { products: { name: string; local: string }[]; status: string };

function SadaLayer({ L, note }: { L: SadaLabels; note?: string }) {
  return (
    <div className="ps-sada">
      <svg className="ps-svg" viewBox="0 0 600 480" aria-hidden="true">
        {/* park boundary and walking paths */}
        <path className="ps-park" pathLength={1} d="M 70 80 C 180 30, 420 40, 540 90 C 590 200, 580 360, 500 430 C 350 470, 170 460, 70 400 C 30 300, 30 170, 70 80 Z" />
        <path className="ps-walk" pathLength={1} d="M 90 150 C 200 170, 260 120, 360 160 S 500 230, 540 200" />
        <path className="ps-walk" pathLength={1} d="M 150 430 C 180 330, 260 300, 330 250 S 420 120, 440 70" />
        {/* water */}
        <ellipse className="ps-water" cx="430" cy="320" rx="70" ry="38" />
        <ellipse className="ps-ripple" cx="430" cy="320" rx="46" ry="22" />
        {/* small tree clusters — quiet, not decorative forests */}
        {[[150, 230], [180, 250], [205, 225], [380, 400], [405, 385], [250, 380]].map(([x, y], i) => (
          <circle key={i} className="ps-tree" cx={x} cy={y} r={i % 2 ? 11 : 14} />
        ))}
        {/* AR viewfinder over the trees */}
        <g className="ps-ar">
          <path d="M 120 190 v -18 h 18 M 248 172 h 18 v 18 M 266 270 v 18 h -18 M 138 288 h -18 v -18" />
          <line className="ps-scan" x1="124" x2="262" y1="230" y2="230" />
        </g>
        {/* intelligent data paths: every sensor reports to the visitor-service hub */}
        <path className="ps-data" pathLength={1} d="M 330 200 C 380 170, 470 140, 520 100" />
        <path className="ps-data" pathLength={1} d="M 455 300 C 500 240, 520 160, 520 100" />
        <path className="ps-data" pathLength={1} d="M 230 345 C 330 300, 430 180, 520 100" />
        <g className="ps-hub">
          <rect x="502" y="82" width="36" height="36" rx="10" />
          <circle cx="520" cy="100" r="4" />
        </g>
        {/* signal markers */}
        <g className="ps-sig ps-sig-1"><circle cx="330" cy="200" r="7" /><circle className="ps-pulse" cx="330" cy="200" r="18" /></g>
        <g className="ps-sig ps-sig-2"><circle cx="455" cy="300" r="7" /><circle className="ps-pulse" cx="455" cy="300" r="18" /></g>
        <g className="ps-sig ps-sig-3"><circle cx="230" cy="345" r="7" /><circle className="ps-pulse" cx="230" cy="345" r="18" /></g>
      </svg>
      {/* labels (HTML for crisp Arabic shaping) */}
      <span className="ps-chip ps-chip-1" style={{ left: '57%', top: '34%' }}>
        <i className="ps-meter"><b style={{ width: '70%' }} /></i>
        {L.crowd}
      </span>
      <span className="ps-chip ps-chip-2" style={{ left: '78%', top: '72%' }}>
        <i className="ps-meter"><b style={{ width: '45%' }} /></i>
        {L.water}
      </span>
      <span className="ps-chip ps-chip-3" style={{ left: '36%', top: '80%' }}>
        <i className="ps-meter"><b style={{ width: '85%' }} /></i>
        {L.care}
      </span>
      <span className="ps-chip ps-chip-ar" style={{ left: '32%', top: '30%' }} dir="ltr">
        {L.ar}
      </span>
      <div className="ps-card ps-saleel" style={{ right: '3%', top: '3%' }}>
        <span className="ps-avatar" aria-hidden="true" />
        <span>
          <strong>{L.assistant}</strong>
          <i className="ps-line" />
          <i className="ps-line short" />
        </span>
      </div>
      {note && <p className="ps-note">{note}</p>}
    </div>
  );
}

function GrowLayer({ L }: { L: GrowLabels }) {
  const nodes = [
    { x: 300, y: 200 },
    { x: 470, y: 235 },
    { x: 130, y: 235 },
  ];
  return (
    <div className="ps-grow">
      <svg className="ps-svg" viewBox="0 0 600 480" aria-hidden="true">
        {/* assessment dimensions at the root — one person's own shape */}
        <g className="ps-root">
          {[0.5, 1].map((k) => (
            <polygon key={k} className="ps-ring" points={pent(300, 405, 42 * k)} />
          ))}
          <polygon className="ps-profile" points={pent(300, 405, 42, [0.85, 0.55, 0.95, 0.65, 0.75])} />
        </g>
        {/* three branches, each to a real experience */}
        <path className="ps-branch ps-b1" pathLength={1} d="M 300 262 C 300 240, 300 222, 300 204" />
        <path className="ps-branch ps-b2" pathLength={1} d="M 300 292 C 360 288, 430 276, 466 240" />
        <path className="ps-branch ps-b3" pathLength={1} d="M 300 292 C 240 288, 170 276, 134 240" />
        {nodes.map((n, i) => (
          <circle key={i} className={`ps-node ps-n${i + 1}`} cx={n.x} cy={n.y} r="6" />
        ))}
      </svg>
      {/* the real interfaces, lifted from the GROW screenshot */}
      {[
        { src: PROJECT_SCREENS.growCards[0], left: '50%', top: '4%' },
        { src: PROJECT_SCREENS.growCards[1], left: '78%', top: '11%' },
        { src: PROJECT_SCREENS.growCards[2], left: '22%', top: '11%' },
      ].map((c, i) => (
        <figure key={c.src} className={`ps-shot ps-s${i + 1}`} style={{ left: c.left, top: c.top }}>
          {/* the real card already carries its product name */}
          <img src={c.src} alt={L.products[i]?.name ?? ''} />
        </figure>
      ))}
      <span className="ps-status">
        <i aria-hidden="true" /> {L.status}
      </span>
    </div>
  );
}

function pent(cx: number, cy: number, r: number, prof?: number[]) {
  return Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const rr = r * (prof ? prof[i] : 1);
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
}

/** Desktop: one sticky stage choreographed by the scroll of both case studies. */
export function ProjectStage({ trigger, sada, grow, note, deps }: { trigger: RefObject<HTMLElement | null>; sada: SadaLabels; grow: GrowLabels; note: string; deps: unknown[] }) {
  useStageTimeline(
    trigger,
    (tl, q0) => {
      // only the sticky desktop stage is choreographed — the inline phone copies stay fully drawn
      const q = (sel: string) => q0(sel.split(',').map((x) => '.duo-sticky ' + x.trim()).join(', '));
      const draw = (sel: string, at: number, dur = 0.06) => tl.fromTo(q(sel), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: 'none' }, at);
      // SADA — the park appears, then each real feature lights up as it is read
      draw('.ps-thread', 0, 0.08);
      draw('.ps-park', 0.01, 0.07);
      draw('.ps-walk', 0.03, 0.07);
      tl.fromTo(q('.ps-water, .ps-ripple, .ps-tree'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.004 }, 0.04);
      tl.fromTo(q('.ps-sig'), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.03, stagger: 0.035 }, 0.1);
      tl.fromTo(q('.ps-chip-1, .ps-chip-2, .ps-chip-3'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.03, stagger: 0.035 }, 0.11);
      tl.fromTo(q('.ps-ar'), { opacity: 0, scale: 1.15, transformOrigin: '30% 45%' }, { opacity: 1, scale: 1, duration: 0.04 }, 0.21);
      tl.fromTo(q('.ps-chip-ar'), { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.22);
      tl.fromTo(q('.ps-scan'), { attr: { y1: 180, y2: 180 } }, { attr: { y1: 282, y2: 282 }, duration: 0.08, ease: 'none' }, 0.22);
      tl.fromTo(q('.ps-saleel'), { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.04 }, 0.27);
      draw('.ps-data', 0.3, 0.08);
      tl.fromTo(q('.ps-hub'), { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.04 }, 0.34);
      // the shared thread: the park path straightens into GROW's trunk
      tl.to(q('.ps-sada'), { opacity: 0, duration: 0.05 }, 0.42);
      tl.to(q('.ps-thread'), { attr: { d: THREAD_GROW }, duration: 0.08, ease: 'sine.inOut' }, 0.44);
      tl.to(q('.ps-thread'), { stroke: '#657554', duration: 0.08 }, 0.44);
      // GROW — a personal profile at the root, three branches, three real experiences
      tl.fromTo(q('.ps-grow'), { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.5);
      tl.fromTo(q('.ps-root'), { opacity: 0, scale: 0.6, transformOrigin: '50% 83%' }, { opacity: 1, scale: 1, duration: 0.05 }, 0.51);
      tl.fromTo(q('.ps-status'), { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.53);
      [1, 2, 3].forEach((i, k) => {
        draw(`.ps-b${i}`, 0.58 + k * 0.08, 0.05);
        tl.fromTo(q(`.ps-n${i}`), { opacity: 0 }, { opacity: 1, duration: 0.02 }, 0.62 + k * 0.08);
        tl.fromTo(q(`.ps-s${i}`), { opacity: 0, y: 24, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.05 }, 0.62 + k * 0.08);
      });
      tl.to({}, { duration: 0.02 }, 1);
    },
    deps,
    { start: 'top top', end: 'bottom bottom', scrub: 0.7 },
  );
  return (
    <div className="ps">
      <div className="ps-frame">
        <svg className="ps-svg ps-thread-svg" viewBox="0 0 600 480" aria-hidden="true">
          <path className="ps-thread" pathLength={1} d={THREAD_SADA} />
        </svg>
        <SadaLayer L={sada} note={note} />
        <GrowLayer L={grow} />
      </div>
    </div>
  );
}

/** Phones / tablets: the same compositions inside each case study. SADA builds itself with scroll,
 *  following the desktop choreography, compressed to the smaller stage. */
export function ProjectStageStatic({ kind, sada, grow, note }: { kind: 'sada' | 'grow'; sada: SadaLabels; grow: GrowLabels; note?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStageTimeline(
    ref,
    (tl, q) => {
      if (kind !== 'sada') return;
      const draw = (sel: string, at: number, dur: number) => tl.fromTo(q(sel), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: 'none' }, at);
      draw('.ps-thread', 0, 0.16);
      draw('.ps-park', 0.03, 0.16);
      draw('.ps-walk', 0.08, 0.14);
      tl.fromTo(q('.ps-water, .ps-ripple, .ps-tree'), { opacity: 0 }, { opacity: 1, duration: 0.1, stagger: 0.01 }, 0.12);
      tl.fromTo(q('.ps-sig'), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.07, stagger: 0.07 }, 0.26);
      tl.fromTo(q('.ps-chip-1, .ps-chip-2, .ps-chip-3'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.07, stagger: 0.07 }, 0.29);
      tl.fromTo(q('.ps-ar'), { opacity: 0, scale: 1.15, transformOrigin: '30% 45%' }, { opacity: 1, scale: 1, duration: 0.08 }, 0.5);
      tl.fromTo(q('.ps-chip-ar'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.53);
      tl.fromTo(q('.ps-scan'), { attr: { y1: 180, y2: 180 } }, { attr: { y1: 282, y2: 282 }, duration: 0.16, ease: 'none' }, 0.53);
      tl.fromTo(q('.ps-saleel'), { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.08 }, 0.64);
      draw('.ps-data', 0.72, 0.16);
      tl.fromTo(q('.ps-hub'), { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.08 }, 0.86);
      tl.to({}, { duration: 0.04 }, 0.96);
    },
    [kind],
    { start: 'top 88%', end: 'bottom 38%', scrub: 0.5 },
  );
  return (
    <div ref={ref} className={`ps ps-static ps-static-${kind}`} {...(kind === 'sada' ? {} : { 'data-reveal': '' })} aria-hidden="true">
      <div className="ps-frame">
        <svg className="ps-svg ps-thread-svg" viewBox="0 0 600 480">
          <path className="ps-thread" pathLength={1} d={kind === 'sada' ? THREAD_SADA : THREAD_GROW} />
        </svg>
        {kind === 'sada' ? <SadaLayer L={sada} note={note} /> : <GrowLayer L={grow} />}
      </div>
    </div>
  );
}
