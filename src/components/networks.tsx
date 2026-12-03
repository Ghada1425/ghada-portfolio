import brand from '../brand.json';

/**
 * Organization entrances drawn as networks — not pasted logos.
 * Each node starts scattered, converges to a point of the organization's geometry,
 * and fine lines connect them into a monochrome structure. GSAP animates attributes (cx/cy, dash).
 */

type P = [number, number];
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- Albilad Capital — wireframe inspired by the logo's geometry ---------- */
// rounded corner top-right, a curved band, a sweeping quarter arc below, rounded bottom-left
const AL_PATHS = [
  'M 30 30 H 300 Q 370 30 370 100 V 158', // upper frame
  'M 30 30 V 178', // upper left edge
  'M 30 178 C 130 118, 270 110, 370 158', // lower edge of the upper band
  'M 30 214 C 130 156, 270 168, 318 370', // the sweeping arc
  'M 30 214 V 320 Q 30 370 80 370 H 318', // lower frame
];
const AL_NODES: P[] = [
  [30, 30], [300, 30], [370, 100], [370, 158], [30, 178], [200, 128],
  [30, 214], [178, 176], [282, 250], [318, 370], [30, 320], [80, 370],
];

export function AlbiladNetwork() {
  const r = seeded(17);
  return (
    <svg className="net net-al" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="al-glow">
          <stop offset="0" stopColor="#d7bb98" stopOpacity="0.13" />
          <stop offset="1" stopColor="#d7bb98" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="net-glow" cx="200" cy="200" r="230" fill="url(#al-glow)" />
      {AL_PATHS.map((d, i) => (
        <path key={i} className="net-line" pathLength={1} d={d} />
      ))}
      {/* faint inner structure — the network behind the form */}
      {AL_NODES.map(([x, y], i) => {
        const [x2, y2] = AL_NODES[(i + 1) % AL_NODES.length];
        return <path key={'s' + i} className="net-line net-soft" pathLength={1} d={`M ${x} ${y} L ${x2} ${y2}`} />;
      })}
      {AL_NODES.map(([x, y], i) => (
        <circle
          key={i}
          className={`net-node ${i === 1 ? 'net-y' : i === 8 ? 'net-r' : ''}`}
          cx={x}
          cy={y}
          r={i === 1 || i === 8 ? 5.5 : 4}
          data-from={`${(r() * 400).toFixed(0)},${(r() * 400).toFixed(0)}`}
          data-to={`${x},${y}`}
        />
      ))}
    </svg>
  );
}

/* ---------- AI Pioneers — a constellation converging on the mark's structure ---------- */
type L = { cx: number; cy: number; kind: string };
const AIP = (brand as unknown as { aip: { size: [number, number]; layers: L[] } }).aip;

export function AipNetwork() {
  const r = seeded(29);
  const W = 400, H = 300;
  // node targets from the real mark's pieces (centre of each element), mapped into the frame
  const marks = AIP.layers.filter((l) => l.kind === 'mark');
  const minY = Math.min(...marks.map((m) => m.cy)), maxY = Math.max(...marks.map((m) => m.cy));
  const minX = Math.min(...marks.map((m) => m.cx)), maxX = Math.max(...marks.map((m) => m.cx));
  const core: P[] = marks.map((m) => [70 + ((m.cx - minX) / (maxX - minX || 1)) * 260, 60 + ((m.cy - minY) / (maxY - minY || 1)) * 180]);
  // satellites: the community around the core
  const sats: P[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    return [W / 2 + Math.cos(a) * (150 + r() * 30), H / 2 + Math.sin(a) * (110 + r() * 20)];
  });
  const all = [...core, ...sats];
  const edges: [P, P, boolean][] = [];
  core.forEach((a, i) => core.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 120) edges.push([a, b, true]); }));
  sats.forEach((s) => {
    let best = core[0], bd = 1e9;
    core.forEach((c) => { const d = Math.hypot(s[0] - c[0], s[1] - c[1]); if (d < bd) { bd = d; best = c; } });
    edges.push([s, best, false]);
  });
  return (
    <svg className="net net-aip" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <radialGradient id="aip-glow">
          <stop offset="0" stopColor="#d7bb98" stopOpacity="0.07" />
          <stop offset="1" stopColor="#d7bb98" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="net-glow" cx={W / 2} cy={H / 2} r="190" fill="url(#aip-glow)" />
      {edges.map(([a, b, strong], i) => (
        <path key={i} className={`net-line ${strong ? '' : 'net-soft'}`} pathLength={1} d={`M ${a[0].toFixed(1)} ${a[1].toFixed(1)} L ${b[0].toFixed(1)} ${b[1].toFixed(1)}`} />
      ))}
      {all.map(([x, y], i) => (
        <circle
          key={i}
          className={`net-node ${i < core.length ? 'net-v' : ''}`}
          cx={x}
          cy={y}
          r={i < core.length ? 7 : 3.5}
          data-from={`${(r() * W).toFixed(0)},${(r() * H).toFixed(0)}`}
          data-to={`${x.toFixed(1)},${y.toFixed(1)}`}
        />
      ))}
    </svg>
  );
}

/** Timeline helper: nodes converge, lines connect, glow arrives. */
export function buildNetwork(tl: gsap.core.Timeline, q: (s: string) => Element[], at = 0, span = 0.5) {
  const nodes = q('.net-node');
  nodes.forEach((n) => {
    const [fx, fy] = (n.getAttribute('data-from') || '0,0').split(',').map(Number);
    const [tx, ty] = (n.getAttribute('data-to') || '0,0').split(',').map(Number);
    tl.fromTo(n, { attr: { cx: fx, cy: fy }, opacity: 0 }, { attr: { cx: tx, cy: ty }, opacity: 1, duration: span * 0.55, ease: 'power2.out' }, at);
  });
  const lines = q('.net-line');
  tl.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: span * 0.4, stagger: (span * 0.25) / Math.max(1, lines.length), ease: 'sine.inOut' }, at + span * 0.45);
  tl.fromTo(q('.net-glow'), { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: span * 0.3 }, at + span * 0.75);
}
