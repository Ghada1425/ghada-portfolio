/**
 * Technologies as typography on a quiet curve. Labels arrive one after another along the line,
 * each tied back to the project by a fine connector. Keyed by project, so switching projects replays it.
 */
export default function TechLine({ items, label, active = true }: { items: string[]; label: string; active?: boolean }) {
  if (!items.length) return null;
  const n = items.length;
  // positions along a gentle arc (percentages of the container)
  const pts = items.map((_, i) => {
    const u = n === 1 ? 0.5 : 0.06 + (0.88 * i) / (n - 1);
    return { x: u * 100, y: 64 - Math.sin(u * Math.PI) * 30 };
  });
  return (
    <div className={`tline ${active ? 'on' : ''}`}>
      <p className="tline-label">{label}</p>
      <div className="tline-stage" dir="ltr">
        <svg className="tline-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="tline-curve" pathLength={1} d="M0 64 Q 50 4, 100 64" />
          {pts.map((p, i) => (
            <line key={i} className="tline-link" x1="50" y1="0" x2={p.x} y2={p.y} style={{ ['--i' as string]: i }} />
          ))}
        </svg>
        <ul className="tline-items">
          {items.map((t, i) => (
            <li key={t + i} style={{ left: `${pts[i].x}%`, top: `${pts[i].y}%`, ['--i' as string]: i }}>
              <span className="tline-dot" aria-hidden="true" />
              <span className="tline-name">{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
