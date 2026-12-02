/**
 * Original, abstract interface compositions. They illustrate ideas from the content file —
 * they are NOT screenshots and are labelled as illustrative wherever they appear.
 */

export function SadaPhone({ labels }: { labels: { crowd: string; water: string; care: string; assistant: string; ar: string } }) {
  return (
    <svg className="ill ill-phone" viewBox="0 0 300 600" aria-hidden="true">
      <defs>
        <linearGradient id="sp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d7bb98" stopOpacity=".55" />
          <stop offset="1" stopColor="#657554" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="288" height="588" rx="42" className="ill-frame" />
      <rect x="112" y="22" width="76" height="8" rx="4" className="ill-dim" />
      {/* map-ish park canvas */}
      <rect x="24" y="52" width="252" height="196" rx="22" fill="url(#sp-sky)" />
      <path className="ill-path" d="M40 210 C 90 160, 130 230, 170 170 S 250 120, 262 92" />
      <circle cx="170" cy="170" r="7" className="ill-gold" />
      <circle cx="170" cy="170" r="18" className="ill-ring ill-pulse" />
      {/* leaf glyph */}
      <path d="M64 96 q 26 -30 52 0 q -26 30 -52 0 z" className="ill-leaf" />
      {/* indicators */}
      {[labels.crowd, labels.water, labels.care].map((l, i) => (
        <g key={l} transform={`translate(24 ${270 + i * 62})`}>
          <rect width="252" height="50" rx="14" className="ill-card" />
          <text x="18" y="30" className="ill-label">{l}</text>
          <rect x="120" y="22" width="112" height="6" rx="3" className="ill-dim" />
          <rect x="120" y="22" width={[78, 52, 92][i]} height="6" rx="3" className="ill-bar" style={{ animationDelay: `${i * 0.4}s` }} />
        </g>
      ))}
      {/* assistant bubble + AR chip */}
      <g transform="translate(24 462)">
        <rect width="170" height="46" rx="23" className="ill-card" />
        <circle cx="23" cy="23" r="11" className="ill-gold" />
        <text x="44" y="28" className="ill-label">{labels.assistant}</text>
      </g>
      <g transform="translate(200 462)">
        <rect width="76" height="46" rx="23" className="ill-chip" />
        <text x="38" y="28" textAnchor="middle" className="ill-label ill-small" direction="ltr">AR</text>
      </g>
      <rect x="24" y="526" width="252" height="44" rx="22" className="ill-dim" />
      <text x="150" y="553" textAnchor="middle" className="ill-label ill-small" direction="ltr">{labels.ar}</text>
    </svg>
  );
}

export function GrowMe() {
  // an organic "style" shape — every person's outline differs
  return (
    <svg className="ill" viewBox="0 0 320 240" aria-hidden="true">
      <circle cx="160" cy="120" r="92" className="ill-ring" />
      <circle cx="160" cy="120" r="60" className="ill-ring" />
      <circle cx="160" cy="120" r="28" className="ill-ring" />
      <path className="ill-blob" d="M160 40 C 214 52, 246 92, 236 132 C 226 176, 186 196, 152 196 C 112 196, 86 168, 92 128 C 98 88, 118 34, 160 40 Z" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <line key={i} x1="160" y1="120" x2={160 + Math.cos(a) * 100} y2={120 + Math.sin(a) * 100} className="ill-axis" />;
      })}
      <path className="ill-path" d="M30 220 C 90 200, 120 230, 170 212 S 270 190, 300 200" />
    </svg>
  );
}

export function GrowEdu() {
  // a group: many different preferences, gently clustered
  const dots = Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.39996;
    const r = 14 + Math.sqrt(i) * 15;
    return { x: 160 + Math.cos(a) * r * 1.25, y: 120 + Math.sin(a) * r * 0.85, k: i % 3 };
  });
  return (
    <svg className="ill" viewBox="0 0 320 240" aria-hidden="true">
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.k === 0 ? 6 : 4} className={d.k === 0 ? 'ill-gold ill-float' : d.k === 1 ? 'ill-leaf ill-float' : 'ill-dot ill-float'} style={{ animationDelay: `${(i % 7) * 0.3}s` }} />
      ))}
      <ellipse cx="160" cy="120" rx="128" ry="92" className="ill-ring" />
    </svg>
  );
}

export function Folio() {
  // a flexible questionnaire being composed
  return (
    <svg className="ill" viewBox="0 0 320 240" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${40 + i * 16} ${30 + i * 56}) rotate(${(i - 1) * 2})`}>
          <rect width="220" height="46" rx="12" className="ill-card" />
          <rect x="16" y="14" width={[120, 90, 140][i]} height="6" rx="3" className="ill-bar" />
          <circle cx="24" cy="32" r="4" className={i === 1 ? 'ill-gold' : 'ill-dot'} />
          <circle cx="40" cy="32" r="4" className="ill-dot" />
          <circle cx="56" cy="32" r="4" className={i === 2 ? 'ill-gold' : 'ill-dot'} />
        </g>
      ))}
      <path className="ill-path" d="M30 222 L 290 222" />
      <circle cx="248" cy="222" r="6" className="ill-gold" />
    </svg>
  );
}

/** Two connected system views for the Albilad chapter — structure only, no data. */
export function SystemPanel({ variant }: { variant: 'it' | 'dc' }) {
  if (variant === 'it') {
    return (
      <svg className="ill" viewBox="0 0 360 220" aria-hidden="true">
        <rect x="4" y="4" width="352" height="212" rx="16" className="ill-frame" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(22 ${28 + i * 36})`}>
            <rect width="44" height="16" rx="8" className={i % 2 ? 'ill-chip' : 'ill-gold-soft'} />
            <rect x="58" y="5" width={[170, 120, 200, 150, 90][i]} height="6" rx="3" className="ill-dim" />
            <circle cx="310" cy="8" r="5" className="ill-gold ill-blink" style={{ animationDelay: `${i * 0.35}s` }} />
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg className="ill" viewBox="0 0 360 220" aria-hidden="true">
      <rect x="4" y="4" width="352" height="212" rx="16" className="ill-frame" />
      {/* a journey: steps, one gap highlighted */}
      <path className="ill-path" d="M40 150 C 90 70, 140 70, 180 120 S 270 170, 320 80" />
      {[
        [40, 150], [110, 86], [180, 120], [250, 146], [320, 80],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i === 2 ? 11 : 7} className={i === 2 ? 'ill-gold' : 'ill-dot'} />
          {i === 2 && <circle cx={x} cy={y} r={22} className="ill-ring ill-pulse" />}
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={40 + i * 40} y={196 - [20, 34, 28, 44, 38, 52, 46][i]} width="18" height={[20, 34, 28, 44, 38, 52, 46][i]} rx="4" className="ill-dim" />
      ))}
    </svg>
  );
}

/** Small glyphs for the "more work" showcase. */
export function WorkGlyph({ i }: { i: number }) {
  const g = [
    // ReleasePulse — pulse line
    <path key="a" className="ill-path" d="M4 40 L 30 40 L 38 18 L 48 62 L 58 30 L 66 40 L 116 40" />,
    // tickets — stacked cards
    <g key="b">{[0, 1, 2].map((k) => <rect key={k} x={10 + k * 8} y={14 + k * 12} width="80" height="22" rx="6" className="ill-card" />)}</g>,
    // automation — loop
    <g key="c"><path className="ill-path" d="M30 40 a 20 20 0 1 1 40 0 a 20 20 0 1 0 40 0" /><circle cx="30" cy="40" r="4" className="ill-gold" /></g>,
    // KPIs — bars
    <g key="d">{[22, 40, 30, 56, 46].map((h, k) => <rect key={k} x={14 + k * 20} y={70 - h} width="12" height={h} rx="3" className={k === 3 ? 'ill-gold' : 'ill-dim'} />)}</g>,
    // circulars — list with status
    <g key="e">{[0, 1, 2].map((k) => <g key={k} transform={`translate(12 ${14 + k * 20})`}><circle cx="6" cy="6" r="5" className={k === 0 ? 'ill-gold' : 'ill-dot'} /><rect x="18" y="3" width={[70, 50, 84][k]} height="6" rx="3" className="ill-dim" /></g>)}</g>,
  ];
  return (
    <svg className="ill ill-glyph" viewBox="0 0 120 80" aria-hidden="true">
      {g[i % g.length]}
    </svg>
  );
}
