/**
 * One artboard that grows with the process: a person and a question → requirements and flow →
 * a wireframe → a working interface with code → a measured improvement.
 * Every stroke uses pathLength=1 so GSAP can draw it on scroll (stroke-dashoffset 1 → 0).
 */
export default function ProcessArt() {
  return (
    <svg className="pa" viewBox="0 0 640 440" aria-hidden="true">
      {/* 01 — understand: a person, a need, a question */}
      <g className="pa-s pa-s1">
        <circle className="pa-d" pathLength={1} cx="170" cy="168" r="34" />
        <path className="pa-d" pathLength={1} d="M106 292 C 106 228, 234 228, 234 292" />
        <path className="pa-d" pathLength={1} d="M262 92 h120 a20 20 0 0 1 20 20 v46 a20 20 0 0 1 -20 20 h-78 l-24 22 v-22 h-18 a20 20 0 0 1 -20 -20 v-46 a20 20 0 0 1 20 -20 z" />
        <text className="pa-q" x="322" y="150" textAnchor="middle">?</text>
      </g>

      {/* 02 — analyze: requirements and a connected flow */}
      <g className="pa-s pa-s2">
        <rect className="pa-d" pathLength={1} x="430" y="84" width="170" height="140" rx="16" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect className="pa-d" pathLength={1} x="452" y={112 + i * 36} width="14" height="14" rx="3" />
            <path className="pa-d pa-tick" pathLength={1} d={`M455 ${119 + i * 36} l4 4 l7 -8`} />
            <path className="pa-d" pathLength={1} d={`M480 ${119 + i * 36} h${[96, 72, 88][i]}`} />
          </g>
        ))}
        <path className="pa-d pa-soft" pathLength={1} d="M404 136 C 418 136, 418 150, 430 150" />
        {[0, 1, 2].map((i) => (
          <rect key={i} className="pa-d" pathLength={1} x={300 + i * 110} y="300" width="80" height="46" rx="10" />
        ))}
        <path className="pa-d pa-soft" pathLength={1} d="M380 323 h30 M490 323 h30" />
        <path className="pa-d pa-soft" pathLength={1} d="M515 224 C 515 260, 450 270, 450 300" />
      </g>

      {/* 03 — design: the idea becomes a screen */}
      <g className="pa-s pa-s3">
        <rect className="pa-d" pathLength={1} x="230" y="40" width="180" height="360" rx="28" />
        <path className="pa-d" pathLength={1} d="M296 62 h48" />
        <rect className="pa-d pa-wire" pathLength={1} x="252" y="86" width="136" height="96" rx="12" />
        <path className="pa-d pa-wire" pathLength={1} d="M252 204 h120 M252 226 h88 M252 248 h104" />
        <rect className="pa-d pa-wire" pathLength={1} x="252" y="282" width="136" height="44" rx="22" />
        <rect className="pa-d pa-wire" pathLength={1} x="252" y="340" width="62" height="36" rx="10" />
        <rect className="pa-d pa-wire" pathLength={1} x="326" y="340" width="62" height="36" rx="10" />
      </g>

      {/* 04 — develop: it comes alive, and code stands behind it */}
      <g className="pa-s pa-s4">
        <rect className="pa-fill pa-f1" x="252" y="86" width="136" height="96" rx="12" />
        <path className="pa-leaf" d="M300 160 q20 -44 44 -50 q-6 40 -44 50 z" />
        <rect className="pa-fill pa-f2" x="252" y="282" width="136" height="44" rx="22" />
        <rect className="pa-fill pa-f3" x="252" y="340" width="62" height="36" rx="10" />
        <rect className="pa-fill pa-f3" x="326" y="340" width="62" height="36" rx="10" />
        <rect className="pa-d" pathLength={1} x="440" y="96" width="160" height="112" rx="14" />
        <text className="pa-code" x="458" y="128">{'</>'}</text>
        <path className="pa-d" pathLength={1} d="M458 148 h70 M474 168 h86 M474 188 h52" />
        <path className="pa-d pa-soft" pathLength={1} d="M440 152 C 420 152, 420 134, 410 134" />
      </g>

      {/* 05 — improve: measured, tested, better */}
      <g className="pa-s pa-s5">
        <rect className="pa-d" pathLength={1} x="40" y="250" width="170" height="118" rx="14" />
        <path className="pa-d pa-grow" pathLength={1} d="M58 346 L92 330 L120 336 L150 306 L188 284" />
        <path className="pa-d pa-grow" pathLength={1} d="M176 282 l12 2 l-3 12" />
        <circle className="pa-badge" cx="402" cy="48" r="17" />
        <path className="pa-d pa-check" pathLength={1} d="M394 48 l6 6 l11 -12" />
        <path className="pa-d pa-soft" pathLength={1} d="M210 300 C 222 300, 222 290, 230 290" />
      </g>
    </svg>
  );
}
