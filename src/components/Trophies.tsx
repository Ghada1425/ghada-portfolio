import { useRef } from 'react';
import { useStageTimeline, prefersReduced } from '../hooks/scroll';

/**
 * Three recognitions as original award sculptures. Each one is drawn first as fine lines,
 * then its pieces drift in and lock together, and a band of champagne light passes over it.
 * Everything is scrubbed by scroll, so scrolling back takes the sculptures apart again.
 */
type M = { n: string; t: string; d: string };

const G = (id: string) => (
  <defs>
    <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#f6e9d2" />
      <stop offset="0.35" stopColor="#e6c99e" />
      <stop offset="0.7" stopColor="#b48e64" />
      <stop offset="1" stopColor="#7d5f45" />
    </linearGradient>
    <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.28" />
    </linearGradient>
    <linearGradient id={`${id}-stone`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4a3830" />
      <stop offset="1" stopColor="#261b17" />
    </linearGradient>
    <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff6e6" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff6e6" stopOpacity="0.75" />
      <stop offset="1" stopColor="#fff6e6" stopOpacity="0" />
    </linearGradient>
    <radialGradient id={`${id}-halo`}>
      <stop offset="0" stopColor="#e9cfa8" stopOpacity="0.35" />
      <stop offset="1" stopColor="#e9cfa8" stopOpacity="0" />
    </radialGradient>
  </defs>
);

/** pieces: [d, fill, drift x, drift y] */
type Piece = [string, string, number, number];

function Sculpture({ id, pieces, mark, clip }: { id: string; pieces: Piece[]; mark?: string; clip: string }) {
  return (
    <svg className="tro-svg" viewBox="0 0 200 250" aria-hidden="true">
      {G(id)}
      <clipPath id={`${id}-clip`}>
        <path d={clip} />
      </clipPath>
      <ellipse className="tro-halo" cx="100" cy="112" rx="96" ry="104" fill={`url(#${id}-halo)`} />
      <ellipse className="tro-floor" cx="100" cy="238" rx="72" ry="7" />
      {pieces.map(([d], i) => (
        <path key={'l' + i} className="tro-line" pathLength={1} d={d} />
      ))}
      {pieces.map(([d, fill, dx, dy], i) => (
        <path key={"f" + i} className="tro-frag" fillRule="evenodd" d={d} fill={fill.replace('#ID', `#${id}`)} data-dx={dx} data-dy={dy} />
      ))}
      <g clipPath={`url(#${id}-clip)`}>
        <rect className="tro-sweep" x="-80" y="0" width="70" height="250" fill={`url(#${id}-sweep)`} transform="skewX(-14)" />
      </g>
      {mark && (
        <text className="tro-mark" x="100" y="219" textAnchor="middle">
          {mark}
        </text>
      )}
    </svg>
  );
}

/* 01 — a first-place cup: bowl, handles, stem, two-step plinth */
const CUP_BOWL = 'M52 34 H148 C148 92 128 120 100 126 C72 120 52 92 52 34 Z';
const CUP_LIP = 'M46 26 H154 V36 H46 Z';
const CUP_HL = 'M30 44 C30 74 44 88 60 92 L62 82 C50 78 40 68 40 48 Z';
const CUP_HR = 'M170 44 C170 74 156 88 140 92 L138 82 C150 78 160 68 160 48 Z';
const CUP_STEM = 'M92 126 H108 L112 168 H88 Z';
const CUP_KNOT = 'M80 166 H120 V176 H80 Z';
const CUP_BASE1 = 'M66 186 H134 L140 206 H60 Z';
const CUP_BASE2 = 'M54 206 H146 V232 H54 Z';
const CUP_SHINE = 'M62 40 C64 76 74 100 88 112 C78 96 72 72 72 40 Z';

/* 02 — an academic distinction medal: ribbon, laurel ring, disc */
const MED_RIB_L = 'M72 18 H96 L110 96 L92 104 Z';
const MED_RIB_R = 'M128 18 H104 L90 96 L108 104 Z';
const MED_RING = 'M100 92 A62 62 0 1 1 99.9 92 Z M100 106 A48 48 0 1 0 100.1 106 Z';
const MED_DISC = 'M100 106 A48 48 0 1 1 99.9 106 Z';
const MED_CAP = 'M100 132 L136 146 L100 160 L64 146 Z';
const MED_CAPB = 'M80 152 V168 C92 176 108 176 120 168 V152 L100 160 Z';
const MED_TASSEL = 'M134 147 V170 H137 V147 Z';
const MED_BASE = 'M60 224 H140 V234 H60 Z';

/* 03 — a fifth-place faceted tower on a plinth */
const TOW_L = 'M100 20 L72 176 H100 Z';
const TOW_R = 'M100 20 L128 176 H100 Z';
const TOW_FACET = 'M100 20 L88 120 L100 176 L112 120 Z';
const TOW_COLLAR = 'M64 176 H136 V188 H64 Z';
const TOW_BASE = 'M52 188 H148 L154 232 H46 Z';

function laurel() {
  // small leaves following the medal ring
  const out: string[] = [];
  for (let k = 0; k < 18; k++) {
    const side = k < 9 ? -1 : 1;
    const j = k % 9;
    const a = Math.PI / 2 + side * (0.35 + j * 0.27);
    const r = 70;
    const cx = 100 + Math.cos(a) * r;
    const cy = 154 + Math.sin(a) * r;
    const rot = (a * 180) / Math.PI + 90 * side;
    out.push(`M${cx.toFixed(1)} ${cy.toFixed(1)} m-7 0 a7 3.2 ${rot.toFixed(0)} 1 0 14 0 a7 3.2 ${rot.toFixed(0)} 1 0 -14 0 Z`);
  }
  return out.join(' ');
}

export default function Trophies({ items, label }: { items: M[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStageTimeline(
    ref,
    (tl, q) => {
      const cards = q('.tro');
      if (prefersReduced()) {
        tl.set(q('.tro-frag, .tro-text, .tro-halo, .tro-mark'), { opacity: 1 });
        return;
      }
      cards.forEach((card, i) => {
        const at = i * 0.22;
        const lines = card.querySelectorAll('.tro-line');
        const frags = [...card.querySelectorAll<SVGPathElement>('.tro-frag')];
        tl.fromTo(lines, { strokeDashoffset: 1, opacity: 0.9 }, { strokeDashoffset: 0, duration: 0.22, stagger: 0.012, ease: 'sine.inOut' }, at);
        frags.forEach((f, k) => {
          const dx = Number(f.dataset.dx || 0);
          const dy = Number(f.dataset.dy || 0);
          tl.fromTo(f, { x: dx, y: dy, opacity: 0, rotation: dx * 0.08, transformOrigin: '50% 50%' }, { x: 0, y: 0, opacity: 1, rotation: 0, duration: 0.2, ease: 'power3.out' }, at + 0.14 + k * 0.012);
        });
        tl.to(lines, { opacity: 0.12, duration: 0.08 }, at + 0.3)
          .fromTo(card.querySelector('.tro-halo'), { opacity: 0, scale: 0.6, transformOrigin: '50% 45%' }, { opacity: 1, scale: 1, duration: 0.16 }, at + 0.3)
          .fromTo(card.querySelector('.tro-sweep'), { x: -20 }, { x: 330, duration: 0.24, ease: 'sine.inOut' }, at + 0.32)
          .fromTo(card.querySelectorAll('.tro-mark'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, at + 0.36)
          .fromTo(card.querySelector('.tro-text'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14 }, at + 0.3);
      });
      tl.to({}, { duration: 0.05 });
    },
    [items],
    { start: 'top 85%', end: 'bottom 70%' },
  );

  const sculptures = [
    <Sculpture
      key="1"
      id="tro1"
      mark="1"
      clip={[CUP_BOWL, CUP_LIP, CUP_HL, CUP_HR, CUP_STEM, CUP_KNOT, CUP_BASE1, CUP_BASE2].join(' ')}
      pieces={[
        [CUP_BASE2, 'url(#ID-stone)', 0, 60],
        [CUP_BASE1, 'url(#ID-stone)', 0, 44],
        [CUP_KNOT, 'url(#ID-metal)', -40, 10],
        [CUP_STEM, 'url(#ID-metal)', 30, 20],
        [CUP_HL, 'url(#ID-metal)', -60, -10],
        [CUP_HR, 'url(#ID-metal)', 60, -10],
        [CUP_BOWL, 'url(#ID-metal)', 0, -50],
        [CUP_LIP, 'url(#ID-metal)', 0, -70],
        [CUP_SHINE, 'rgba(255,246,230,0.35)', 0, -50],
      ]}
    />,
    <Sculpture
      key="2"
      id="tro2"
      clip={[MED_RIB_L, MED_RIB_R, MED_RING, MED_DISC, MED_BASE].join(' ')}
      pieces={[
        [MED_BASE, 'url(#ID-stone)', 0, 40],
        [MED_RIB_L, '#5a4236', -50, -40],
        [MED_RIB_R, '#6d5142', 50, -40],
        [MED_RING, 'url(#ID-metal)', 0, 60],
        [MED_DISC, 'url(#ID-stone)', 0, 40],
        [laurel(), 'url(#ID-metal)', 0, 30],
        [MED_CAPB, 'url(#ID-metal)', 0, 30],
        [MED_CAP, 'url(#ID-metal)', 0, -30],
        [MED_TASSEL, '#e9cfa8', 20, -20],
      ]}
    />,
    <Sculpture
      key="3"
      id="tro3"
      mark="5"
      clip={[TOW_L, TOW_R, TOW_COLLAR, TOW_BASE].join(' ')}
      pieces={[
        [TOW_BASE, 'url(#ID-stone)', 0, 60],
        [TOW_COLLAR, 'url(#ID-metal)', 0, 40],
        [TOW_L, 'url(#ID-metal)', -50, -30],
        [TOW_R, 'url(#ID-metal)', 50, -30],
        [TOW_R, 'url(#ID-shade)', 50, -30],
        [TOW_FACET, 'rgba(255,246,230,0.22)', 0, -60],
      ]}
    />,
  ];

  return (
    <div className="tros" ref={ref} role="list" aria-label={label}>
      {items.slice(0, 3).map((m, i) => (
        <article className="tro" role="listitem" key={m.n}>
          <div className="tro-stage">{sculptures[i]}</div>
          <div className="tro-text">
            <p className="tro-n">{m.n}</p>
            <h4 className="tro-t">{m.t}</h4>
            <p className="tro-d">{m.d}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
