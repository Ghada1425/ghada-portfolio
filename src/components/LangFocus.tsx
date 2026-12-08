import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from '../hooks/scroll';
import type { Lang } from '../content';

/**
 * Language selector with a camera-style focus frame: four fine corner brackets that sit on the
 * active language. Each time the page opens, once the header has appeared, the frame makes one calm
 * pass — a slow glide across to the other language, a breath, and back — opening very slightly as it
 * travels and tightening as it settles, like a lens finding focus. The frame is decorative; each
 * option is a real button with its own keyboard focus ring.
 */

export default function LangFocus({ lang, onChoose, label }: { lang: Lang; onChoose: (l: Lang) => void; label: string }) {
  const group = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const scanning = useRef(false);
  const pass = useRef<gsap.core.Timeline | null>(null);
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
      if (frame.current) gsap.to(frame.current, { opacity: 1, scale: 1, duration: 0.3, overwrite: 'auto' });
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
    const timer = window.setTimeout(() => {
      const home = boxOf(current.current);
      const away = boxOf(current.current === 'en' ? 'ar' : 'en');
      if (!home || !away) return;
      scanning.current = true;
      const at = (b: typeof home) => ({ x: b.x, y: b.y, width: b.w, height: b.h });
      gsap.set(f, { ...at(home), opacity: 1, scale: 1, transformOrigin: '50% 50%' });
      pass.current = gsap
        .timeline({
          onComplete: () => {
            scanning.current = false;
            pass.current = null;
            place(current.current, true);
          },
        })
        .to(f, { ...at(away), scale: 1.07, duration: 1.15, ease: 'sine.inOut' })
        .to(f, { ...at(home), scale: 1.07, duration: 1.4, ease: 'power3.inOut' }, '+=0.35')
        .to(f, { scale: 1, duration: 0.7, ease: 'power2.out' }, '-=0.3');
    }, 1100);
    return () => {
      window.clearTimeout(timer);
      pass.current?.kill();
      pass.current = null;
      scanning.current = false;
      gsap.set(f, { opacity: 1, scale: 1 });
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
