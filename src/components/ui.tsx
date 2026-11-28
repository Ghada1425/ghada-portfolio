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
 * Entirely scroll-driven: the caller passes progress (0..1) to `api.current(p)`.
 * The letters travel along a real SVG text path whose curvature changes with the same progress,
 * so when scrolling stops, the sentence stops; scrolling up plays it backwards.
 */
export function WaveSentence({ api }: { api: { current: ((p: number) => void) | null } }) {
  const pathRef = useRef<SVGPathElement>(null);
  const textRef = useRef<SVGTextPathElement>(null);
  const textEl = useRef<SVGTextElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 3000;
  const H = 300;

  useEffect(() => {
    // one continuous line, wider than the viewport: where does the visible window begin and end on the path?
    const draw = (p: number) => {
      const svg = svgRef.current;
      const amp = 16 + 18 * Math.sin(Math.PI * p);
      const phase = 0.6 + p * 2.2;
      let d = '';
      for (let i = 0; i <= 140; i++) {
        const x = (i / 140) * W;
        const y = H / 2 + Math.sin((x / W) * Math.PI * 3.2 + phase) * amp;
        d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      pathRef.current?.setAttribute('d', d);
      const svgW = svg?.getBoundingClientRect().width || W;
      const view = Math.min(1, window.innerWidth / svgW);
      const start = (1 - view) / 2 + 0.012; // the first word starts just inside the left edge of the screen
      const len = (textEl.current?.getComputedTextLength() || W * 0.55) / W;
      const end = start - len - 0.04; // …and the last word leaves past the left edge
      textRef.current?.setAttribute('startOffset', ((start + (end - start) * p) * 100).toFixed(3) + '%');
    };
    api.current = draw;
    draw(0);
    const onR = () => draw(0);
    window.addEventListener('resize', onR);
    document.fonts?.ready.then(() => draw(0));
    return () => {
      api.current = null;
      window.removeEventListener('resize', onR);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="wave" lang="en" dir="ltr">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={WAVE_SENTENCE} preserveAspectRatio="xMidYMid meet">
        <path id="wave-path" className="wave-guide" ref={pathRef} d={`M 0 ${H / 2} L ${W} ${H / 2}`} />
        <text ref={textEl} className="wave-text" aria-hidden="true">
          <textPath ref={textRef} href="#wave-path" startOffset="20%">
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
export function Wordmark({ text, label }: { text: string; label: string }) {
  return (
    <h1 className="wordmark" aria-label={label}>
      <span aria-hidden="true">{text}</span>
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
        const top = bb.y + bb.height * 0.08, bot = bb.y + bb.height * 0.95;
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
    <svg className={`signature ${go ? 'draw' : ''} ${className}`} viewBox="0 0 640 170" lang="en" direction="ltr" role="img" aria-label={text}>
      <defs>
        <mask id={`pen-${id}`} maskUnits="userSpaceOnUse" x="-20" y="-40" width="680" height="250">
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
