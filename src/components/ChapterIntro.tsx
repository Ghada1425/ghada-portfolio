import { useRef, type ReactNode } from 'react';
import { useStageTimeline } from '../hooks/scroll';

/**
 * Chapter introductions — the living thread takes a new formation before each chapter.
 * Scroll draws the formation and reveals the title; continuing to scroll moves the camera
 * into it (scale + fade) so the chapter feels entered, not cut to. No pinning.
 */
export type IntroKind = 'light' | 'process' | 'sada' | 'grow' | 'work' | 'gateway' | 'constellation' | 'numbers' | 'finale';

type N = [number, number];

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function Art({ kind }: { kind: IntroKind }) {
  const C = 'ci-d';
  switch (kind) {
    case 'light':
      return (
        <>
          <path className={C} pathLength={1} d="M 260 180 H 740" />
          <circle className="ci-node ci-glow" cx="500" cy="180" r="5" />
        </>
      );
    case 'process': {
      const xs = [180, 340, 500, 660, 820];
      return (
        <>
          <path className={C} pathLength={1} d="M 120 210 C 260 150, 380 260, 500 190 S 760 140, 880 200" />
          <path className={`${C} ci-soft`} pathLength={1} d="M 140 180 H 860" />
          {xs.map((x, i) => (
            <g key={x}>
              <circle className="ci-node" cx={x} cy="180" r="6" />
              <text className="ci-tick" x={x} y="214" textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>
            </g>
          ))}
        </>
      );
    }
    case 'sada': {
      const r = seeded(9);
      const pts: N[] = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        return [500 + Math.cos(a) * (170 + r() * 90), 180 + Math.sin(a) * (80 + r() * 40)];
      });
      pts.push([500, 180]);
      return (
        <>
          <path className={`${C} ci-soft`} pathLength={1} d="M 250 190 C 330 80, 640 70, 760 160 C 800 260, 560 300, 380 270 C 280 250, 230 230, 250 190 Z" />
          {pts.slice(0, -1).map((p, i) => (
            <path key={i} className={C} pathLength={1} d={`M ${p[0].toFixed(0)} ${p[1].toFixed(0)} L 500 180`} />
          ))}
          {pts.map((p, i) => (
            <circle key={i} className={`ci-node ${i % 3 === 0 ? 'ci-olive' : ''}`} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 9 : 5} />
          ))}
        </>
      );
    }
    case 'grow':
      return (
        <>
          <path className={C} pathLength={1} d="M 500 320 V 210" />
          <path className={C} pathLength={1} d="M 500 210 C 500 170, 420 150, 340 110" />
          <path className={C} pathLength={1} d="M 500 210 V 80" />
          <path className={C} pathLength={1} d="M 500 210 C 500 170, 580 150, 660 110" />
          <path className={`${C} ci-soft`} pathLength={1} d="M 340 110 C 310 90, 300 70, 290 50 M 340 110 C 300 110, 270 100, 250 90" />
          <path className={`${C} ci-soft`} pathLength={1} d="M 660 110 C 690 90, 700 70, 710 50 M 660 110 C 700 110, 730 100, 750 90" />
          {([[500, 320], [340, 110], [500, 80], [660, 110]] as N[]).map(([x, y], i) => (
            <circle key={i} className={`ci-node ${i ? 'ci-olive' : ''}`} cx={x} cy={y} r={i ? 7 : 5} />
          ))}
        </>
      );
    case 'work': {
      const xs = [220, 360, 500, 640, 780];
      return (
        <>
          <path className={C} pathLength={1} d="M 140 180 C 300 120, 420 240, 520 180 S 760 150, 860 180" />
          <path className={`${C} ci-strong`} pathLength={1} d="M 160 180 H 840" />
          {xs.map((x, i) => (
            <g key={x}>
              <circle className="ci-node" cx={x} cy="180" r="7" />
              <text className="ci-tick" x={x} y="152" textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>
            </g>
          ))}
        </>
      );
    }
    case 'gateway':
      return (
        <>
          {[-1, 1].map((s) => (
            <path key={s} className={`${C} ci-soft`} pathLength={1} d={`M ${500 + s * 360} 40 C ${500 + s * 260} 120, ${500 + s * 180} 160, ${500 + s * 110} 180`} />
          ))}
          <path className={C} pathLength={1} d="M 420 320 V 170 Q 420 90 500 90 Q 580 90 580 170 V 320" />
          <path className={`${C} ci-soft`} pathLength={1} d="M 380 320 H 620" />
          {([[420, 320], [580, 320], [500, 90], [420, 170], [580, 170]] as N[]).map(([x, y], i) => (
            <circle key={i} className={`ci-node ${i === 2 ? 'ci-gold' : ''}`} cx={x} cy={y} r="6" />
          ))}
        </>
      );
    case 'constellation': {
      const pts: N[] = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) pts.push([340 + col * 80 + (row % 2) * 40, 100 + row * 80]);
      const edges: [N, N][] = [];
      pts.forEach((a, i) => pts.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 95) edges.push([a, b]); }));
      return (
        <>
          {edges.map(([a, b], i) => (
            <path key={i} className={`${C} ${i % 3 ? 'ci-soft' : ''}`} pathLength={1} d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} />
          ))}
          {pts.map(([x, y], i) => (
            <circle key={i} className={`ci-node ${i % 4 === 1 ? 'ci-violet' : ''}`} cx={x} cy={y} r={i % 4 === 1 ? 7 : 5} />
          ))}
        </>
      );
    }
    case 'numbers':
      return (
        <>
          {[0.42, 0.68, 0.3, 0.55].map((w, i) => (
            <g key={i}>
              <path className={C} pathLength={1} d={`M 200 ${100 + i * 55} H ${200 + w * 600}`} />
              <circle className="ci-node" cx={200 + w * 600} cy={100 + i * 55} r="5" />
            </g>
          ))}
        </>
      );
    case 'finale':
      return (
        <>
          <path className={C} pathLength={1} d="M 100 230 C 260 120, 360 300, 470 200 S 490 150, 500 170" />
          <circle className="ci-node ci-gold ci-light" cx="500" cy="170" r="7" />
        </>
      );
  }
}

export default function ChapterIntro({ kind, index, title, sub, children }: { kind: IntroKind; index: string; title: string; sub?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useStageTimeline(
    ref,
    (tl, q) => {
      const paths = q('.ci-d');
      const nodes = q('.ci-node, .ci-tick');
      // the thread arrives and organizes…
      tl.fromTo(q('.ci-halo'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'sine.out' }, 0.02);
      if (paths.length) tl.fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, stagger: 0.12 / paths.length, ease: 'sine.inOut' }, 0.05);
      if (nodes.length) tl.fromTo(nodes, { opacity: 0, scale: 0.2, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.12, stagger: 0.14 / nodes.length }, 0.16);
      tl.fromTo(q('.ci-n'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.12 }, 0.24);
      tl.fromTo(q('.ci-title'), { clipPath: 'inset(0 0 100% 0)', y: 24 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.16, ease: 'power2.out' }, 0.28);
      tl.fromTo(q('.ci-sub'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.38);
      // …then the camera moves into the formation and the chapter begins
      tl.to(q('.ci-art'), { scale: 1.7, opacity: 0, duration: 0.34, ease: 'power1.in' }, 0.62);
      tl.to(q('.ci-halo'), { scale: 1.8, opacity: 0, duration: 0.34, ease: 'power1.in' }, 0.62);
      tl.to(q('.ci-text'), { y: -40, opacity: 0, duration: 0.28, ease: 'power1.in' }, 0.7);
    },
    [kind, title],
    { start: 'top 80%', end: 'bottom 10%', scrub: 0.6 },
  );
  return (
    <div className={`ci ci-${kind}`} ref={ref} aria-hidden="true">
      <div className="ci-stage">
        <span className="ci-halo" />
        <svg className="ci-art" viewBox="0 0 1000 360" preserveAspectRatio="xMidYMid meet">
          <Art kind={kind} />
        </svg>
        <div className="ci-text">
          <p className="ci-n">{index}</p>
          <p className="ci-title">{title}</p>
          {sub && <p className="ci-sub">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
