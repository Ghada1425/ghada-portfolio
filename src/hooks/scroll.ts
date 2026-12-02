import { useEffect, useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { world, measure } from '../world/store';

gsap.registerPlugin(ScrollTrigger);

export const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Master timeline: one ScrollTrigger spanning the entire document feeds the shared store.
 * Native scrolling is preserved (no hijacking) — keyboard, anchors and assistive tech keep working.
 */
export function useScrollSystem(lang: string) {
  useLayoutEffect(() => {
    world.reduced = prefersReduced();
    world.mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    const root = document.documentElement;
    const master = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onRefresh: () => {
        measure();
        world.scroll = window.scrollY;
      },
      onUpdate: (self) => {
        world.scroll = self.scroll();
        root.style.setProperty('--progress', self.progress.toFixed(4));
      },
    });
    measure();
    world.scroll = window.scrollY;
    world.smooth = window.scrollY;

    const onMove = (e: PointerEvent) => {
      world.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => {
      world.reduced = mq.matches;
      root.classList.toggle('reduced', mq.matches);
    };
    onMq();
    mq.addEventListener('change', onMq);
    // fonts change line heights → re-measure
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(document.body);
    return () => {
      master.kill();
      window.removeEventListener('pointermove', onMove);
      mq.removeEventListener('change', onMq);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    // after a language switch the layout reflows
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [lang]);
}

/**
 * Scrubbed timeline bound to a section (sticky stage: top→top … bottom→bottom).
 * Everything is reversible by construction — scrolling back plays it backwards.
 */
export function useStageTimeline(
  ref: RefObject<HTMLElement | null>,
  build: (tl: gsap.core.Timeline, q: (sel: string) => Element[]) => void | (() => void),
  deps: unknown[] = [],
  opts: { start?: string; end?: string; scrub?: number | boolean } = {},
) {
  useLayoutEffect(() => {
    let ctx: gsap.Context | null = null;
    let cancelled = false;
    const setup = () => {
    const el = ref.current;
    if (cancelled || !el) return;
    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: opts.start ?? 'top top',
          end: opts.end ?? 'bottom bottom',
          scrub: prefersReduced() ? true : opts.scrub ?? 1,
        },
      });
      // a cleanup returned by build runs when the context is reverted
      return build(tl, gsap.utils.selector(el));
    }, el);
    };
    // a trigger owned by an ancestor component gets its ref only after this child's layout effect — wait one microtask
    if (ref.current) setup();
    else queueMicrotask(() => {
      setup();
      ScrollTrigger.refresh();
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Generic scrubbed reveals inside a container:
 *  [data-reveal]       → rises into place
 *  [data-words] .wi    → words rise out of a mask
 *  [data-line]         → hairline draws
 */
export function useReveals(ref: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]', el).forEach((n) => {
        gsap.fromTo(
          n,
          { y: 26, opacity: 0 },
          {
            y: 0, opacity: 1, ease: 'power2.out',
            scrollTrigger: { trigger: n, start: 'top 92%', end: 'top 62%', scrub: 0.6 },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-words]', el).forEach((n) => {
        gsap.fromTo(
          n.querySelectorAll('.wi'),
          { yPercent: 115, rotate: 0.001 },
          {
            yPercent: 0, stagger: 0.06, ease: 'power3.out',
            scrollTrigger: { trigger: n, start: 'top 90%', end: 'top 55%', scrub: 0.6 },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-line]', el).forEach((n) => {
        gsap.fromTo(
          n,
          { scaleX: 0 },
          { scaleX: 1, ease: 'none', scrollTrigger: { trigger: n, start: 'top 95%', end: 'top 50%', scrub: 0.6 } },
        );
      });
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Run heavy preparation only when an element is about a screen away, never during page load. */
export function whenNear(el: Element, run: () => void, margin = '130% 0px') {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    run();
  }, { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

export { gsap, ScrollTrigger };

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __ST: typeof ScrollTrigger }).__ST = ScrollTrigger;
