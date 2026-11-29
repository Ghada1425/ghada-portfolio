import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from '../hooks/scroll';
import type { Lang } from '../content';

/**
 * Language selector with a camera-style focus frame: four fine corner brackets that sit on the
 * active language. On a visitor's very first entry (no saved choice, never seen before) the frame
 * scans between the two options, slows, and settles on English. The frame is decorative; each
 * option is a real button with its own keyboard focus ring.
 */
const SEEN = 'langIntroSeen';

export default function LangFocus({ lang, onChoose, label }: { lang: Lang; onChoose: (l: Lang) => void; label: string }) {
  const group = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const scanning = useRef(false);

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

  // first-ever visit: a brief scan that settles on English
  useEffect(() => {
    let saved: string | null = null;
    let seen: string | null = null;
    try {
      saved = localStorage.getItem('lang');
      seen = localStorage.getItem(SEEN);
    } catch {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (saved || seen || reduced || lang !== 'en') return;
    const f = frame.current;
    const en = boxOf('en');
    const ar = boxOf('ar');
    if (!f || !en || !ar) return;
    scanning.current = true;
    const to = (b: typeof en, d: number, ease: string) => ({ x: b.x, y: b.y, width: b.w, height: b.h, duration: d, ease });
    const tl = gsap.timeline({
      delay: 0.5,
      onComplete: () => {
        scanning.current = false;
        try {
          localStorage.setItem(SEEN, '1');
        } catch {
          /* ignore */
        }
      },
    });
    gsap.set(f, { x: en.x, y: en.y, width: en.w, height: en.h, opacity: 0 });
    tl.to(f, { opacity: 1, duration: 0.3 })
      .to(f, to(ar, 0.42, 'sine.inOut'))
      .to(f, to(en, 0.5, 'sine.inOut'))
      .to(f, to(ar, 0.62, 'sine.inOut'))
      .to(f, to(en, 0.9, 'power3.out'))
      .to(f, { scale: 1.12, duration: 0.14, ease: 'sine.out', transformOrigin: '50% 50%' }, '-=0.05')
      .to(f, { scale: 1, duration: 0.35, ease: 'power2.out' })
      .fromTo(f, { '--glow': 1 }, { '--glow': 0, duration: 1.2 }, '<');
    return () => {
      tl.kill();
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
