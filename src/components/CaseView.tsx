import { useEffect, useRef, type ReactNode } from 'react';

/**
 * A case study laid out as an editorial document: a hero with an original technical diagram,
 * a section index, and numbered sections that reveal as they enter the panel.
 * Every word comes from the approved content; diagrams are illustrative, never screenshots.
 */
export type CaseSection = { key: string; label: string; body: ReactNode };
export type CaseData = {
  index: string;
  category: string;
  name: string;
  latin?: string;
  title?: string;
  badge?: { kind: 'award' | 'status' | 'private'; text: string };
  art?: ReactNode;
  sections: CaseSection[];
};

export function CaseView({ data, navLabel, open }: { data: CaseData; navLabel: string; open: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!open || !root) return;
    const secs = [...root.querySelectorAll<HTMLElement>('.cv-sec, .cv-hero')];
    secs.forEach((s) => s.classList.remove('in'));
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
      { root: root.closest('dialog'), threshold: 0.12 },
    );
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [open]);
  const go = (key: string) => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-sec="${key}"]`);
    el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <article className="cv" ref={ref}>
      <header className="cv-hero">
        {data.art && <div className="cv-art">{data.art}</div>}
        <p className="cv-kicker">
          <span className="cv-idx">{data.index}</span>
          <span className="cv-rule" aria-hidden="true" />
          <span>{data.category}</span>
        </p>
        <h2 className="cv-name">
          {data.name} {data.latin && <span className="cv-latin">{data.latin}</span>}
        </h2>
        {data.title && <p className="cv-title">{data.title}</p>}
        {data.badge && (
          <p className={`cv-badge cv-badge-${data.badge.kind}`}>
            <span className="cv-badge-dot" aria-hidden="true" />
            {data.badge.text}
          </p>
        )}
      </header>
      {data.sections.length > 3 && (
        <nav className="cv-nav" aria-label={navLabel}>
          {data.sections.map((s, i) => (
            <button key={s.key} type="button" onClick={() => go(s.key)}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {s.label}
            </button>
          ))}
        </nav>
      )}
      {data.sections.map((s, i) => (
        <section className="cv-sec" key={s.key} data-sec={s.key} aria-labelledby={`cv-${s.key}`}>
          <p className="cv-sec-n" aria-hidden="true">
            {String(i + 1).padStart(2, '0')}
          </p>
          <h3 className="cv-sec-t" id={`cv-${s.key}`}>
            {s.label}
          </h3>
          <div className="cv-sec-b">{s.body}</div>
        </section>
      ))}
    </article>
  );
}

/* ---------------- building blocks ---------------- */

export function CvCards({ items }: { items: ReactNode[] }) {
  return (
    <ol className="cv-cards">
      {items.map((it, i) => (
        <li key={i}>
          <span className="cv-card-n">{String(i + 1).padStart(2, '0')}</span>
          <div>{it}</div>
        </li>
      ))}
    </ol>
  );
}

/** A horizontal (vertical on phones) line of stages joined by a drawn path. */
export function CvProcess({ steps, note }: { steps: string[]; note?: string }) {
  return (
    <div className="cv-proc">
      <ol>
        {steps.map((s, i) => (
          <li key={s} style={{ ['--i' as string]: i }}>
            <span className="cv-proc-dot" aria-hidden="true" />
            <span className="cv-proc-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="cv-proc-t">{s}</span>
          </li>
        ))}
      </ol>
      {note && <p className="cv-note">{note}</p>}
    </div>
  );
}

export function CvTech({ items }: { items: string[] }) {
  return (
    <ul className="cv-tech">
      {items.map((t) => (
        <li key={t} dir="ltr">
          {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- original diagrams ---------------- */

/** SADA: a park drawn as a sensor map — three signals flow to one assistant. */
export function SadaDiagram({ labels }: { labels: { crowd: string; water: string; care: string; assistant: string; ar: string } }) {
  const sig: [number, number, string][] = [
    [92, 86, labels.crowd],
    [86, 214, labels.water],
    [214, 236, labels.care],
  ];
  return (
    <svg className="cv-svg" viewBox="0 0 480 300" role="img" aria-label="">
      <path className="cv-d cv-soft" d="M40 60 Q 40 30 80 30 H 300 Q 340 30 340 70 V 250 Q 340 280 300 280 H 70 Q 40 280 40 240 Z" />
      <path className="cv-d cv-soft" d="M60 150 C 120 110, 170 190, 230 140 S 310 110, 330 90" />
      <ellipse className="cv-d cv-water" cx="140" cy="214" rx="46" ry="22" />
      {[[250, 70], [270, 100], [110, 120], [200, 200], [290, 210]].map(([x, y], i) => (
        <circle key={i} className="cv-tree" cx={x} cy={y} r={9} />
      ))}
      {sig.map(([x, y], i) => (
        <path key={i} className="cv-d cv-flow" d={`M ${x} ${y} C ${x + 120} ${y}, 330 150, 410 150`} style={{ ['--i' as string]: i }} />
      ))}
      {sig.map(([x, y, l], i) => (
        <g key={l} className="cv-node-g" style={{ ['--i' as string]: i }}>
          <circle className="cv-node" cx={x} cy={y} r="6" />
          <text className="cv-lbl" x={x} y={y - 14} textAnchor="middle">
            {l}
          </text>
        </g>
      ))}
      <g className="cv-node-g" style={{ ['--i' as string]: 3 }}>
        <circle className="cv-hub-glow" cx="410" cy="150" r="30" />
        <circle className="cv-hub" cx="410" cy="150" r="9" />
        <text className="cv-lbl cv-lbl-strong" x="410" y="196" textAnchor="middle">
          {labels.assistant}
        </text>
      </g>
      <rect className="cv-d cv-ar" x="226" y="118" width="72" height="56" rx="8" />
      <text className="cv-lbl" x="262" y="190" textAnchor="middle" direction="ltr">
        {labels.ar}
      </text>
    </svg>
  );
}

/** GROW: one root, three branches — the product family. */
export function GrowDiagram({ products }: { products: { name: string; local: string }[] }) {
  const ends: [number, number][] = [
    [90, 70],
    [240, 46],
    [390, 70],
  ];
  return (
    <svg className="cv-svg" viewBox="0 0 480 300" role="img" aria-label="">
      <path className="cv-d cv-soft" d="M240 268 C 236 290, 200 292, 180 286 M240 268 C 244 290, 280 292, 300 286 M240 268 C 240 290, 240 296, 238 298" />
      <path className="cv-d cv-trunk" d="M240 268 C 240 220, 242 190, 240 160" />
      {ends.map(([x, y], i) => (
        <path key={i} className="cv-d cv-branch" d={`M 240 160 C 240 ${120 - i * 6}, ${x} ${y + 70}, ${x} ${y + 14}`} style={{ ['--i' as string]: i }} />
      ))}
      {ends.map(([x, y], i) => (
        <g key={i} className="cv-node-g" style={{ ['--i' as string]: i + 1 }}>
          <circle className="cv-hub-glow" cx={x} cy={y} r="22" />
          <circle className="cv-node cv-olive" cx={x} cy={y} r="8" />
          <text className="cv-lbl cv-lbl-strong" x={x} y={y + 34} textAnchor="middle" direction="ltr">
            {products[i]?.name}
          </text>
          {products[i]?.local && (
            <text className="cv-lbl" x={x} y={y + 50} textAnchor="middle">
              {products[i].local}
            </text>
          )}
        </g>
      ))}
      <circle className="cv-node" cx="240" cy="160" r="5" />
    </svg>
  );
}

/** Smaller projects: an abstract signal → system → insight line. */
export function WorkDiagram({ i }: { i: number }) {
  const shapes = [
    // AI agent: inputs converge on one decision node
    <g key="a">
      {[60, 120, 180, 240].map((y, k) => (
        <path key={k} className="cv-d cv-flow" d={`M 40 ${y} C 160 ${y}, 200 150, 300 150`} style={{ ['--i' as string]: k }} />
      ))}
      <circle className="cv-hub-glow" cx="320" cy="150" r="34" />
      <circle className="cv-hub" cx="320" cy="150" r="10" />
      <path className="cv-d" d="M 340 150 H 440" />
    </g>,
    // tickets dashboard: lanes of cards
    <g key="b">
      {[0, 1, 2].map((c) => (
        <g key={c}>
          <rect className="cv-d cv-soft" x={70 + c * 120} y="50" width="100" height="200" rx="10" />
          {[0, 1, 2].slice(0, 3 - (c === 2 ? 1 : 0)).map((r) => (
            <rect key={r} className="cv-card-shape" x={80 + c * 120} y={70 + r * 52} width="80" height="38" rx="6" style={{ ['--i' as string]: c + r }} />
          ))}
        </g>
      ))}
    </g>,
    // automation: files pass through a gear-like loop
    <g key="c">
      {[0, 1, 2].map((k) => (
        <rect key={k} className="cv-card-shape" x={50} y={80 + k * 50} width="60" height="36" rx="5" style={{ ['--i' as string]: k }} />
      ))}
      <circle className="cv-d" cx="240" cy="150" r="54" />
      <circle className="cv-d cv-soft" cx="240" cy="150" r="30" />
      <path className="cv-d cv-flow" d="M 110 150 H 186 M 294 150 H 370" />
      <rect className="cv-card-shape" x="370" y="128" width="64" height="44" rx="6" style={{ ['--i' as string]: 3 }} />
    </g>,
    // performance dashboard: bars and a trend
    <g key="d">
      {[90, 140, 110, 180, 150, 210].map((h, k) => (
        <rect key={k} className="cv-card-shape" x={70 + k * 58} y={260 - h} width="34" height={h} rx="4" style={{ ['--i' as string]: k }} />
      ))}
      <path className="cv-d cv-flow" d="M 87 150 L 145 110 L 203 132 L 261 84 L 319 104 L 377 56" />
    </g>,
    // circulars: a timeline of documents with status points
    <g key="e">
      <path className="cv-d" d="M 60 150 H 420" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect className="cv-card-shape" x={70 + k * 92} y={k % 2 ? 160 : 70} width="70" height="70" rx="6" style={{ ['--i' as string]: k }} />
          <circle className={`cv-node ${k < 2 ? 'cv-olive' : ''}`} cx={105 + k * 92} cy="150" r="6" />
        </g>
      ))}
    </g>,
  ];
  return (
    <svg className="cv-svg" viewBox="0 0 480 300" role="img" aria-label="">
      {shapes[i % shapes.length]}
    </svg>
  );
}
