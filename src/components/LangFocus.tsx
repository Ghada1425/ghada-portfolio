import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from '../hooks/scroll';
import type { Lang } from '../content';

/**
 * Language selector with a camera-style focus frame: four fine corner brackets that sit on the
 * active language. Each time the page opens, the frame makes one calm pass — a slow glide across to
 * the other language, a breath, and back — opening very slightly as it travels and tightening as it
 * settles, like a lens finding focus, then it rests. The glide runs on the compositor (each corner
 * moves by transform alone), so the page's own first work — fonts, the opening's set-up — cannot
 * make it stutter; it also waits for a calm moment before it starts. The frame is
 * decorative; each option is a real button with its own keyboard focus ring.
 */

export default function LangFocus({ lang, onChoose, label }: { lang: Lang; onChoose: (l: Lang) => void; label: string }) {
  const group = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const scanning = useRef(false);
  const pass = useRef<{ kill: () => void } | null>(null);
  const current = useRef(lang);
  current.current = lang;

  const boxOf = (l: Lang) => {
    const g = group.current;
    const b = g?.querySelector<HTMLElement>(`[data-lang="${l}"]`);
    if (!g || !b) return null;
    const gr = g.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    return { x: br.left - gr.left - 7, y: br.top - gr.top - 5, w: br.width + 14, h: br.height + 10 };
  };

  const place = (l: Lang, animate: boolean) => {
    const f = frame.current;
    const b = boxOf(l);
    if (!f || !b) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(f, { x: b.x, y: b.y, width: b.w, height: b.h, duration: animate && !reduced ? 0.55 : 0, ease: 'power3.out', overwrite: true });
  };

  // follow the active language (also after the header mirrors for RTL)
  useLayoutEffect(() => {
    // a choice made during the opening pass ends the pass: the frame goes straight to it
    if (scanning.current && pass.current) {
      pass.current.kill();
      pass.current = null;
      scanning.current = false;
      if (frame.current) gsap.set(frame.current, { opacity: 1, scale: 1 });
    }
    // wait for the document direction to flip (set in an effect) before measuring
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => !scanning.current && place(lang, true));
    });
    const onResize = () => !scanning.current && place(lang, false);
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    if (group.current) ro.observe(group.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // the opening pass: across to the other language and back, settling on the one being shown
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const f = frame.current;
    if (!f) return;
    let timer = 0, raf = 0, last = 0, calm = 0, ended = false;
    const mounted = performance.now();
    const begin = () => {
      if (ended) return;
      ended = true;
      const home = boxOf(current.current);
      const away = boxOf(current.current === 'en' ? 'ar' : 'en');
      if (!home || !away) return;
      scanning.current = true;
      gsap.set(f, { x: home.x, y: home.y, width: home.w, height: home.h, opacity: 1, scale: 1 });
      // each corner travels from its place on the active option to its place on the other one and back,
      // opening a touch on the way (the lens breathing) and tightening as it settles
      const corners = Array.from(f.querySelectorAll<HTMLElement>('.lf-c'));
      const sides: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1]]; // tl, tr, bl, br
      const T = 3200;
      const glide = 'cubic-bezier(0.37, 0, 0.63, 1)', back = 'cubic-bezier(0.65, 0, 0.35, 1)', settle = 'cubic-bezier(0.22, 1, 0.36, 1)';
      const runs = corners.map((c, k) => {
        const [sx, sy] = sides[k];
        const open = (b: typeof home) => [(sx ? 1 : -1) * b.w * 0.035, (sy ? 1 : -1) * b.h * 0.035];
        const [ax, ay] = open(away), [hx, hy] = open(home);
        const dx = away.x + sx * away.w - (home.x + sx * home.w) + ax;
        const dy = away.y + sy * away.h - (home.y + sy * home.h) + ay;
        const at = (x: number, y: number) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        return c.animate(
          [
            { transform: at(0, 0), easing: glide },
            { transform: at(dx, dy), offset: 0.36 },
            { transform: at(dx, dy), offset: 0.47, easing: back },
            { transform: at(hx, hy), offset: 0.86, easing: settle },
            { transform: at(0, 0) },
          ],
          { duration: T, fill: 'none' },
        );
      });
      const finish = () => {
        if (!scanning.current) return;
        scanning.current = false;
        pass.current = null;
        place(current.current, true);
      };
      runs[0]?.finished.then(finish, () => {});
      pass.current = { kill: () => runs.forEach((a) => a.cancel()) };
    };
    // wait for a quiet main thread: a run of smooth frames, at least a moment after the page appears (at most 6 s)
    const watch = (now: number) => {
      if (ended) return;
      calm = last && now - last < 26 ? calm + 1 : 0;
      last = now;
      if ((calm >= 18 && now - mounted > 1200) || now - mounted > 6000) {
        timer = window.setTimeout(begin, 150);
        return;
      }
      raf = requestAnimationFrame(watch);
    };
    const go = () => {
      if (!ended && !raf) raf = requestAnimationFrame(watch);
    };
    if (document.fonts?.ready) document.fonts.ready.then(go, go);
    else go();
    return () => {
      ended = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      pass.current?.kill();
      pass.current = null;
      scanning.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lf" ref={group} role="group" aria-label={label}>
      <span className="lf-frame" ref={frame} aria-hidden="true">
        <i className="lf-c lf-tl" />
        <i className="lf-c lf-tr" />
        <i className="lf-c lf-bl" />
        <i className="lf-c lf-br" />
      </span>
      <button type="button" className={`lf-opt ${lang === 'ar' ? 'on' : ''}`} data-lang="ar" lang="ar" aria-pressed={lang === 'ar'} onClick={() => lang !== 'ar' && onChoose('ar')}>
        عربي
      </button>
      <span className="lf-sep" aria-hidden="true">/</span>
      <button type="button" className={`lf-opt ${lang === 'en' ? 'on' : ''}`} data-lang="en" lang="en" aria-pressed={lang === 'en'} onClick={() => lang !== 'en' && onChoose('en')}>
        English
      </button>
    </div>
  );
}
