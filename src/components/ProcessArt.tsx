/**
 * One drawing that is never erased: each step of the process adds its layer to the same system.
 *   01 a person and a question → 02 requirements and their flow → 03 the first screen, still an outline →
 *   04 the screen works, with code and connected systems behind it → 05 results are measured and return to the person
 * `playProcess` draws the layers and moves the view across them with scroll: close to each new part, then back
 * until the whole system is visible.
 * Strokes use pathLength=1 (dash offset 1 → 0); their width follows the view, so lines stay fine at every distance.
 */

type Frame = { x: number; y: number; w: number; h: number };
/** what the view rests on at each step */
const WIDE: Frame[] = [
  { x: -6, y: 8, w: 300, h: 290 },
  { x: 14, y: 26, w: 440, h: 376 },
  { x: 236, y: 22, w: 430, h: 436 },
  { x: 392, y: 22, w: 430, h: 436 },
  { x: -4, y: 20, w: 838, h: 498 },
];
const FOCUS = [0.04, 0.27, 0.5, 0.73, 0.96];

const D = ({ d, c = '' }: { d: string; c?: string }) => <path className={`pa-d ${c}`} pathLength={1} d={d} />;
const R = ({ x, y, w, h, r, c = '' }: { x: number; y: number; w: number; h: number; r: number; c?: string }) => (
  <rect className={`pa-d ${c}`} pathLength={1} x={x} y={y} width={w} height={h} rx={r} />
);

export default function ProcessArt() {
  const f = WIDE[0];
  return (
    <svg className="pa" viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} style={{ ['--vw' as string]: f.w }} direction="ltr" aria-hidden="true">
      {/* 01 — understand: a person, a need, a question */}
      <g className="pa-s pa-s1">
        <circle className="pa-d pa-panel" pathLength={1} cx="95" cy="168" r="30" />
        <D d="M41 268 C41 212 149 212 149 268" />
        <D c="pa-panel" d="M150 52 h70 a16 16 0 0 1 16 16 v44 a16 16 0 0 1 -16 16 h-50 l-20 18 v-18 a16 16 0 0 1 -16 -16 v-44 a16 16 0 0 1 16 -16 z" />
        <text className="pa-q" x="185" y="106" textAnchor="middle">?</text>
        <D c="pa-answer" d="M171 91 l10 10 l19 -21" />
      </g>

      {/* 02 — analyze: requirements, and the flow between them */}
      <g className="pa-s pa-s2">
        <D c="pa-soft" d="M236 90 H270 a20 20 0 0 1 20 20 V160" />
        <R c="pa-panel" x={220} y={160} w={140} h={132} r={14} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <R x={238} y={182 + i * 36} w={14} h={14} r={3.5} />
            <D c="pa-tick" d={`M241 ${189 + i * 36} l3.6 3.8 l6.4 -7.4`} />
            <D d={`M264 ${189 + i * 36} h${[76, 54, 66][i]}`} />
          </g>
        ))}
        <D c="pa-soft" d="M290 292 V338" />
        {[0, 1, 2].map((i) => (
          <R key={i} c="pa-panel" x={196 + i * 68} y={338} w={52} h={42} r={9} />
        ))}
        <D c="pa-soft" d="M248 359 H264" />
        <D c="pa-soft" d="M316 359 H332" />
      </g>

      {/* 03 — design: the idea becomes a screen, still in outline, inside its guides */}
      <g className="pa-s pa-s3">
        <D c="pa-soft" d="M384 359 H430" />
        <R c="pa-panel" x={430} y={45} w={160} h={390} r={26} />
        <D d="M488 66 h44" />
        <R c="pa-wire" x={450} y={88} w={120} h={96} r={11} />
        <D c="pa-wire" d="M450 206 h104" />
        <D c="pa-wire" d="M450 224 h76" />
        <D c="pa-wire" d="M450 242 h92" />
        <R c="pa-wire" x={450} y={268} w={120} h={38} r={19} />
        <R c="pa-wire" x={450} y={324} w={54} h={54} r={10} />
        <R c="pa-wire" x={516} y={324} w={54} h={54} r={10} />
        <D d="M490 414 h40" />
        <g className="pa-guides">
          {['M416 60 V31 H445', 'M575 31 H604 V60', 'M604 420 V449 H575', 'M445 449 H416 V420'].map((d) => (
            <D key={d} c="pa-gold" d={d} />
          ))}
        </g>
      </g>

      {/* 04 — develop: the screen comes alive; code and systems connect behind it */}
      <g className="pa-s pa-s4">
        <rect className="pa-fill pa-f1" x="450" y="88" width="120" height="96" rx="11" />
        <path className="pa-fill pa-leaf" d="M490 166 q18 -44 46 -52 q-6 42 -46 52 z" />
        <rect className="pa-fill pa-f2" x="450" y="268" width="120" height="38" rx="19" />
        <rect className="pa-fill pa-f3" x="450" y="324" width="54" height="54" rx="10" />
        <rect className="pa-fill pa-f3" x="516" y="324" width="54" height="54" rx="10" />
        <D c="pa-soft" d="M590 130 H640" />
        <R c="pa-panel" x={640} y={72} w={150} h={118} r={13} />
        <text className="pa-fill pa-code" x="656" y="101">{'</>'}</text>
        <D d="M656 122 h62" />
        <D d="M672 140 h78" />
        <D d="M672 158 h48" />
        <D d="M656 174 h30" />
        <D c="pa-soft" d="M590 268 H642" />
        <D c="pa-panel" d="M642 246 a26 8 0 0 1 52 0 V292 a26 8 0 0 1 -52 0 Z" />
        <D d="M642 246 a26 8 0 0 0 52 0" />
        <D d="M642 269 a26 8 0 0 0 52 0" />
        <D c="pa-soft" d="M694 268 H736" />
        <R c="pa-panel" x={736} y={243} w={54} h={50} r={10} />
        <D d="M750 260 h26" />
        <D d="M750 275 h16" />
        <D c="pa-soft" d="M763 190 V243" />
      </g>

      {/* 05 — improve: results are measured, and go back to the person it began with */}
      <g className="pa-s pa-s5">
        <D c="pa-soft" d="M590 382 H640" />
        <R c="pa-panel" x={640} y={330} w={150} h={108} r={13} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} className="pa-bar" x={658 + i * 24} y={420 - [16, 24, 22, 38, 52][i]} width="12" height={[16, 24, 22, 38, 52][i]} rx="2.5" />
        ))}
        <D c="pa-grow" d="M657 392 L688 382 L712 386 L740 364 L772 348" />
        <circle className="pa-badge" cx="588" cy="48" r="16" />
        <D c="pa-check" d="M580.5 48.5 l5.4 5.4 l10 -11" />
        <D c="pa-loop" d="M715 438 V470 a24 24 0 0 1 -24 24 H119 a24 24 0 0 1 -24 -24 V286" />
        <D c="pa-loop" d="M87 296 L95 285 L103 296" />
      </g>
    </svg>
  );
}

type Q = (sel: string) => Element[];

/** the first layer is drawn while the section arrives, so the stage is never empty */
export function enterProcess(tl: gsap.core.Timeline, q: Q) {
  // only properties the main timeline never touches: both may still be catching up with a fast scroll
  tl.fromTo(q('.pr-art'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.3)
    .fromTo(q('.pa-s1 .pa-d:not(.pa-answer)'), { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 0.42, stagger: 0.1, ease: 'sine.inOut' }, 0.32)
    .fromTo(q('.pa-q'), { attr: { 'fill-opacity': 0 } }, { attr: { 'fill-opacity': 1 }, duration: 0.14 }, 0.84);
}

export function playProcess(tl: gsap.core.Timeline, q: Q) {
  const svg = q('.pa')[0] as SVGSVGElement;
  const view = { ...WIDE[0] };
  const look = () => {
    svg.setAttribute('viewBox', `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
    svg.style.setProperty('--vw', view.w.toFixed(1));
  };
  look();
  for (let i = 1; i < 5; i++) {
    const at = FOCUS[i] - 0.115, g = `.pa-s${i + 1}`;
    tl.fromTo(view, { ...WIDE[i - 1] }, { ...WIDE[i], duration: i === 4 ? 0.14 : 0.13, ease: 'sine.inOut', immediateRender: false, onUpdate: look }, at);
    // the new layer draws itself in order, one part after another
    const parts = q(`${g} .pa-d`), span = 0.1;
    tl.fromTo(q(g), { opacity: 0 }, { opacity: 1, duration: 0.02 }, at + 0.03);
    tl.fromTo(parts, { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 0.045, stagger: (span - 0.045) / parts.length, ease: 'sine.inOut' }, at + 0.035);
    // what came before steps back, but stays
    if (i < 3) tl.fromTo(q(`.pa-s${i}`), { opacity: 1 }, { opacity: 0.5, duration: 0.08, immediateRender: false }, at + 0.03);
  }
  // 04 — the outline fills in, and its guides are no longer needed
  tl.fromTo(q('.pa-s4 .pa-fill'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.009 }, 0.665)
    .fromTo(q('.pa-wire'), { opacity: 1 }, { opacity: 0.45, duration: 0.05, immediateRender: false }, 0.68)
    .fromTo(q('.pa-guides'), { opacity: 1 }, { opacity: 0, duration: 0.05, immediateRender: false }, 0.64)
    // 05 — the whole system is lit, and the question has its answer
    .fromTo(q('.pa-s1, .pa-s2'), { opacity: 0.5 }, { opacity: 0.92, duration: 0.07, immediateRender: false }, 0.87)
    .fromTo(q('.pa-bar'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.04, stagger: 0.007, ease: 'sine.out' }, 0.89)
    .fromTo(q('.pa-badge'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.03, ease: 'sine.out' }, 0.91)
    .fromTo(q('.pa-q'), { opacity: 1 }, { opacity: 0, duration: 0.02, immediateRender: false }, 0.95)
    .fromTo(q('.pa-answer'), { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 0.03 }, 0.965);
}
