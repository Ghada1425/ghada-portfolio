import { useId, Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { WAVE_SENTENCE, SIGNATURE_LATIN } from '../content';

/** Words wrapped in masks so they can rise into view (scrubbed by useReveals). */
export function Words({ text, as: Tag = 'span', className }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'; className?: string }) {
  const words = text.split(' ');
  return (
    <Tag className={className} data-words aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" aria-hidden="true">
            <span className="wi">{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </Tag>
  );
}

export function Kicker({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="kicker" data-reveal>
      <span className="kicker-n">{index}</span>
      <span className="kicker-rule" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/**
 * The approved wave sentence — always in English.
 * The letters sit on a real SVG text path: a gentle, still wave, the sentence centred on the screen. It moves only
 * with scroll — the caller passes progress 0..1 to `api.current(p)` and the line swells and flows as the sentence
 * drifts along it; scrolling up plays it backwards. On narrow screens it is set just small enough to fit.
 */
export function WaveSentence({ api }: { api: { current: ((p: number) => void) | null } }) {
  const pathRef = useRef<SVGPathElement>(null);
  const textRef = useRef<SVGTextPathElement>(null);
  const textEl = useRef<SVGTextElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 3000;
  const H = 300;

  useEffect(() => {
    let p = 0;
    // the drawn width and the sentence's length change only with the layout and the font, so they are read then
    let textLen = W * 0.2;
    const measure = () => {
      const svg = svgRef.current, t = textEl.current;
      if (!svg || !t) return;
      t.style.fontSize = '';
      const svgW = svg.getBoundingClientRect().width || W;
      const len = t.getComputedTextLength() || W * 0.2;
      // the whole sentence stays on screen: if it is wider than the room, it is set a little smaller
      const room = window.innerWidth * 0.92, wide = len * (svgW / W);
      if (wide > room) {
        const k = room / wide;
        t.style.fontSize = `${parseFloat(getComputedStyle(t).fontSize) * k}px`;
        textLen = len * k;
      } else textLen = len;
    };
    const shape = () => {
      const amp = 30 + 18 * Math.sin(Math.PI * p);
      const phase = 0.6 + p * 3.2;
      let d = '';
      let run = 0, mid = 0, px = 0, py = 0;
      for (let i = 0; i <= 160; i++) {
        const u = i / 160, x = u * W;
        const y = H / 2 + Math.sin(u * Math.PI * 3.2 + phase) * amp + Math.sin(u * Math.PI * 7.4 + 1.3 - p * 2.4) * amp * 0.28;
        if (i) run += Math.hypot(x - px, y - py);
        if (i === 80) mid = run; // the screen's centre, measured along the line
        px = x;
        py = y;
        d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      pathRef.current?.setAttribute('d', d);
      // centred at rest; with scroll the sentence drifts gently to the left along its line
      textRef.current?.setAttribute('startOffset', (mid - p * textLen * 0.3).toFixed(1));
    };
    const draw = (next: number) => {
      p = next;
      shape();
    };
    measure();
    api.current = draw;
    draw(0);
    const onR = () => {
      measure();
      shape();
    };
    const ro = new ResizeObserver(onR);
    if (svgRef.current) ro.observe(svgRef.current);
    window.addEventListener('resize', onR);
    document.fonts?.ready.then(onR);
    return () => {
      api.current = null;
      ro.disconnect();
      window.removeEventListener('resize', onR);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="wave" lang="en" dir="ltr">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={WAVE_SENTENCE} preserveAspectRatio="xMidYMid meet">
        <path id="wave-path" className="wave-guide" ref={pathRef} d={`M 0 ${H / 2} L ${W} ${H / 2}`} />
        <text ref={textEl} className="wave-text" textAnchor="middle" aria-hidden="true">
          <textPath ref={textRef} href="#wave-path" startOffset="1500">
            {WAVE_SENTENCE}
          </textPath>
        </text>
      </svg>
    </div>
  );
}

/**
 * The Arabic wordmark. Kashida extensions are real tatweel joins (U+0640) placed only between
 * connecting letters, rendered in the same face — the lettering itself lengthens; nothing is scaled.
 */
/**
 * The Arabic name types itself from right to left. The word is always rendered whole, so every
 * letter keeps its true connected shape; a clip uncovers it one keystroke at a time (letters take a
 * keystroke each, the kashida extensions glide), with a fine caret at the edge.
 */
export function Wordmark({ text, label }: { text: string; label: string }) {
  const inner = useRef<HTMLSpanElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTyping(false);
      return;
    }
    let timer = 0;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      const node = el.firstChild;
      if (!node || node.nodeType !== 3) return setTyping(false);
      const box = el.getBoundingClientRect();
      const chars = Array.from(text);
      // left edge of the typed (right-hand) part after each keystroke
      const stops: { x: number; dt: number }[] = [];
      let offset = 0;
      chars.forEach((ch) => {
        offset += ch.length;
        const r = document.createRange();
        r.setStart(node, 0);
        r.setEnd(node, offset);
        const rects = Array.from(r.getClientRects());
        const left = rects.length ? Math.min(...rects.map((q) => q.left)) : box.right;
        stops.push({ x: Math.max(0, left - box.left), dt: ch === 'ـ' ? 22 : ch === ' ' ? 170 : 105 });
      });
      let i = 0;
      const step = () => {
        if (cancelled) return;
        if (i >= stops.length) {
          el.style.clipPath = 'inset(-20% 0 -40% 0)';
          caret.current?.classList.add('done');
          setTyping(false);
          return;
        }
        const x = stops[i].x;
        el.style.clipPath = `inset(-20% 0 -40% ${x}px)`;
        if (caret.current) caret.current.style.left = `${x}px`;
        timer = window.setTimeout(step, stops[i].dt);
        i++;
      };
      el.style.clipPath = `inset(-20% 0 -40% ${box.width}px)`;
      if (caret.current) caret.current.style.left = `${box.width}px`;
      timer = window.setTimeout(step, 520);
    };
    const fonts = document.fonts?.load ? document.fonts.load('80px Amiri').catch(() => undefined) : Promise.resolve();
    fonts.then(() => requestAnimationFrame(run));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);
  return (
    <h1 className={`wordmark ${typing ? 'is-typing' : ''}`} aria-label={label}>
      <span className="wm-type" aria-hidden="true">
        <span ref={inner} className="wm-ink">{text}</span>
        <span ref={caret} className="wm-caret" />
      </span>
    </h1>
  );
}

/** Handwritten signature: stroke draws, then ink fills. */
export function Signature({ text = SIGNATURE_LATIN, className = '' }: { text?: string; className?: string }) {
  const [go, setGo] = useState(false);
  const [pen, setPen] = useState('');
  const textRef = useRef<SVGTextElement>(null);
  const id = useId().replace(/:/g, '');
  useEffect(() => {
    let ok = true;
    const start = () => {
      if (!ok) return;
      // the invisible pen: an up-and-down stroke that travels through the letters in writing order
      const t = textRef.current;
      if (t) {
        const bb = t.getBBox();
        // reach well past the glyph box: script capitals (the G) rise above the font's ascent
        const top = bb.y - bb.height * 0.25, bot = bb.y + bb.height * 1.1;
        const step = 11;
        let d = `M ${(bb.x - 6).toFixed(1)} ${((top + bot) / 2).toFixed(1)}`;
        let up = true;
        for (let x = bb.x; x <= bb.x + bb.width + step; x += step) {
          const y = up ? top : bot;
          d += ` Q ${(x - step / 2).toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${((top + bot) / 2 + (up ? -1 : 1) * (bot - top) * 0.1).toFixed(1)}`;
          up = !up;
        }
        setPen(d);
      }
      setGo(true);
    };
    if (document.fonts?.load) document.fonts.load('80px "Mrs Saint Delafield"').then(start, start);
    else start();
    const fallback = setTimeout(start, 1600);
    return () => {
      ok = false;
      clearTimeout(fallback);
    };
  }, []);
  return (
    <svg className={`signature ${go ? 'draw' : ''} ${className}`} viewBox="0 -30 640 210" lang="en" direction="ltr" role="img" aria-label={text}>
      <defs>
        <mask id={`pen-${id}`} maskUnits="userSpaceOnUse" x="-80" y="-140" width="800" height="440">
          {pen && <path className="sig-pen" d={pen} pathLength={1} />}
        </mask>
      </defs>
      <text ref={textRef} className="sig-ink" x="320" y="118" textAnchor="middle" aria-hidden="true" mask={pen ? `url(#pen-${id})` : undefined}>
        {text}
      </text>
    </svg>
  );
}

export function Chips({ items }: { items: string[] }) {
  return (
    <ul className="chips" dir="ltr">
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

/** Accessible case-study panel built on the native <dialog>. */
export function CaseStudy({
  open, onClose, title, closeLabel, children,
}: { open: boolean; onClose: () => void; title: string; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="case" onClose={onClose} aria-label={title} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="case-inner">
        <button className="case-close" onClick={onClose}>
          {closeLabel} <span aria-hidden="true">✕</span>
        </button>
        {children}
      </div>
    </dialog>
  );
}
