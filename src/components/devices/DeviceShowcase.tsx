import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStageTimeline, prefersReduced } from '../../hooks/scroll';
import { useLang } from '../../i18n';
import type { Rig } from './rig';

/** the middle of the turn between two screens, as a share of one step (see HOLD in rig.ts) */
const TURN = 0.79;

export type Step = { title: string; text: string; alt: string; src: string };

function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Fetch the scene code and the real screens in the background while the opening is being read, so the device is
 * already there when its section arrives, also on a slow connection. One at a time, and the first screen of each
 * project before all the others.
 */
const queue: { url: string; order: number }[] = [];
const asked = new Set<string>();
let busy = false;
function next() {
  const job = queue.sort((a, b) => a.order - b.order).shift();
  busy = !!job;
  if (!job) return;
  const img = new Image();
  img.crossOrigin = 'anonymous'; // the same request three.js will make, so it is answered from the cache
  img.onload = img.onerror = next;
  img.src = job.url;
}
function warmUp(urls: string[]) {
  const id = window.setTimeout(() => {
    import('./rig').catch(() => {});
    urls.forEach((url, i) => {
      if (asked.has(url)) return;
      asked.add(url);
      queue.push({ url, order: i ? 10 + queue.length : 0 });
    });
    if (!busy) next();
  }, 900);
  return () => window.clearTimeout(id);
}

/**
 * A pinned showcase that opens a featured project with its real product: the device comes out of the shade as
 * the section arrives, the story stands beside it.
 * Scroll turns the device from one real screen to the next; each screen names itself in the list.
 * Without WebGL the same screens appear as framed images.
 */
export default function DeviceShowcase({ kind, steps, head, cta }: { kind: 'sada' | 'grow'; steps: Step[]; head: ReactNode; cta: ReactNode }) {
  const { lang } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rig = useRef<Rig | null>(null);
  const prog = useRef({ p: 0, enter: 0 });
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [gl] = useState(webgl);
  const n = steps.length;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => warmUp(steps.map((s) => s.src)), [kind]);

  // the scene itself is built only when the showcase is near
  useEffect(() => {
    const el = ref.current, c = canvas.current;
    if (!el || !c || !gl) return;
    let dead = false, started = false, seen = false;
    const start = () => {
      if (started) return;
      started = true;
      import('./rig').then(({ createRig }) => {
        if (dead) return;
        const r = createRig(c, { kind, screens: steps.map((s) => s.src), rtl: document.documentElement.dir === 'rtl', reduced: prefersReduced(), onReady: () => !dead && setReady(true) });
        rig.current = r;
        r.set(prog.current.p, prog.current.enter);
        r.visible(seen);
      });
    };
    const near = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: '150% 0px' });
    const on = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      rig.current?.visible(seen);
    });
    near.observe(el);
    on.observe(c);
    return () => {
      dead = true;
      near.disconnect();
      on.disconnect();
      rig.current?.dispose();
      rig.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, gl, lang]);

  useStageTimeline(
    ref,
    (tl, q) => {
      const s = { p: 0 };
      const fills = q('.dvx-fill') as HTMLElement[];
      const render = () => {
        prog.current.p = s.p;
        rig.current?.set(s.p, prog.current.enter);
        const u = Math.min(0.9999, Math.max(0, s.p)) * n;
        const i = Math.floor(u);
        // the caption changes in the middle of the turn, together with the screen
        setStep(Math.min(n - 1, i + (u - i > TURN ? 1 : 0)));
        fills.forEach((f, j) => (f.style.transform = `scaleX(${j < i ? 1 : j === i ? (u - i).toFixed(3) : 0})`));
      };
      render();
      tl.to(s, { p: 1, duration: 1, ease: 'none', onUpdate: render }, 0);
    },
    [lang],
    { start: 'top top', end: 'bottom bottom', scrub: 1.3 },
  );

  // the arrival: device and title emerge together before the stage settles
  useStageTimeline(
    ref,
    (tl, q) => {
      const s = { e: prefersReduced() ? 1 : 0 };
      const render = () => {
        prog.current.enter = s.e;
        rig.current?.set(prog.current.p, s.e);
      };
      render();
      if (prefersReduced()) return;
      tl.to(s, { e: 1, duration: 1, ease: 'none', onUpdate: render }, 0)
        .fromTo(q('.dvx-pool'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.1)
        .fromTo(q('.dvx-head > *, .dvx-steps, .dvx-cta'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.08, ease: 'power2.out' }, 0.4);
    },
    [lang],
    { start: 'top 92%', end: 'top top', scrub: 1.2 },
  );

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const p = (i + 0.4) / n;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * p, behavior: prefersReduced() ? 'auto' : 'smooth' });
  };

  return (
    <div className={`dvx dvx-${kind}`} ref={ref} style={{ ['--n' as string]: n }}>
      <div className="dvx-sticky">
        <div className="dvx-pool" aria-hidden="true" />
        {gl ? (
          <canvas ref={canvas} className={`dvx-canvas ${ready ? 'on' : ''}`} aria-hidden="true" />
        ) : (
          <img className="dvx-fallback" src={steps[step].src} alt={steps[step].alt} />
        )}
        <div className="wrap dvx-wrap">
          <div className="dvx-copy">
            {head}
            <ol className="dvx-steps">
              {steps.map((s, i) => (
                <li key={s.title} className={i === step ? 'on' : ''}>
                  <button type="button" onClick={() => jump(i)} aria-current={i === step ? 'step' : undefined}>
                    <span className="dvx-n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="dvx-t">{s.title}</span>
                  </button>
                  <p className="dvx-d">{s.text}</p>
                  <span className="dvx-track" aria-hidden="true">
                    <span className="dvx-fill" />
                  </span>
                </li>
              ))}
            </ol>
            <div className="dvx-cta">{cta}</div>
          </div>
        </div>
        {gl && <p className="sr-only">{steps.map((s) => s.alt).join(' · ')}</p>}
      </div>
    </div>
  );
}
