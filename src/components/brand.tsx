/** public files respect the deploy base path (e.g. /ghada-portfolio/ on GitHub Pages) */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '');
import { useRef, type RefObject } from 'react';
import { useStageTimeline } from '../hooks/scroll';
import brand from '../brand.json';

/**
 * Logo assembly — the original artwork, split only into its own genuine layers
 * (same canvas, same colours, same proportions). Scroll brings each layer home;
 * when complete, a soft light passes once across the finished mark.
 */
type Layer = { src: string; from: { x: number; y: number; z?: number; r?: number; s?: number }; reveal?: 'mask-rtl' | 'mask-ltr' };

export function LogoAssembly({
  layers, full, aspect, trigger, label, range = ['top 80%', 'bottom bottom'], deps = [],
}: {
  layers: Layer[];
  full: string;
  aspect: number;
  trigger: RefObject<HTMLElement | null>;
  label: string;
  range?: [string, string];
  deps?: unknown[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  useStageTimeline(
    trigger,
    (tl, q) => {
      const els = q('.lg-layer');
      els.forEach((el, i) => {
        const L = layers[i];
        if (L.reveal) {
          const start = L.reveal === 'mask-rtl' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
          tl.fromTo(el, { clipPath: start, opacity: 0.2 }, { clipPath: 'inset(0 0% 0 0%)', opacity: 1, duration: 0.22, ease: 'power2.out' }, 0.5 + i * 0.03);
        } else {
          const f = L.from;
          tl.fromTo(
            el,
            { xPercent: f.x, yPercent: f.y, z: f.z ?? 0, rotate: f.r ?? 0, scale: f.s ?? 1, opacity: 0, filter: 'blur(6px)' },
            { xPercent: 0, yPercent: 0, z: 0, rotate: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power3.out' },
            0.04 + i * 0.045,
          );
        }
      });
      tl.fromTo(q('.lg-sheen'), { backgroundPositionX: '-280%' }, { backgroundPositionX: '380%', duration: 0.2, ease: 'none' }, 0.78);
      tl.fromTo(q('.lg-shadow'), { opacity: 0, scaleX: 0.4 }, { opacity: 1, scaleX: 1, duration: 0.3 }, 0.55);
      tl.to({}, { duration: 0.02 }, 1);
    },
    deps,
    { start: range[0], end: range[1] },
  );
  return (
    <div className="lg" ref={ref} role="img" aria-label={label} style={{ aspectRatio: String(aspect) }}>
      <div className="lg-stack">
        {layers.map((l) => (
          <img key={l.src} className="lg-layer" src={l.src} alt="" draggable={false} />
        ))}
        <span className="lg-sheen" style={{ WebkitMaskImage: `url(${full})`, maskImage: `url(${full})` }} />
      </div>
      <span className="lg-shadow" aria-hidden="true" />
    </div>
  );
}

const A = brand as unknown as {
  albilad: { size: [number, number] };
  aip: { size: [number, number]; layers: { file: string; cx: number; cy: number; kind: string }[] };
};

export function AlbiladLogo({ trigger, label, deps, range = ['top top', 'bottom bottom'] }: { trigger: RefObject<HTMLElement | null>; label: string; deps?: unknown[]; range?: [string, string] }) {
  return (
    <LogoAssembly
      trigger={trigger}
      label={label}
      deps={deps}
      aspect={A.albilad.size[0] / A.albilad.size[1]}
      full={asset("/brand/albilad.png")}
      layers={[
        { src: asset('/brand/albilad-yellow.png'), from: { x: 0, y: -70, z: 120, r: -6 } },
        { src: asset('/brand/albilad-red.png'), from: { x: 0, y: 70, z: -120, r: 6 } },
      ]}
      range={range}
    />
  );
}

export function AiPioneersLogo({ trigger, label, deps, range = ['top top', 'bottom bottom'] }: { trigger: RefObject<HTMLElement | null>; label: string; deps?: unknown[]; range?: [string, string] }) {
  const layers: Layer[] = A.aip.layers.map((l, i) => {
    if (l.kind === 'ar') return { src: asset(`/brand/${l.file}`), from: { x: 0, y: 0 }, reveal: 'mask-rtl' };
    if (l.kind === 'en') return { src: asset(`/brand/${l.file}`), from: { x: 0, y: 0 }, reveal: 'mask-ltr' };
    // each node drifts in from beyond its final place, like ideas finding their connection
    const dx = (l.cx - 0.52) * 160 + (i % 2 ? 18 : -18);
    const dy = (l.cy - 0.3) * 140 - 30;
    return { src: asset(`/brand/${l.file}`), from: { x: dx, y: dy, z: 80 + i * 20, s: 0.7, r: (i % 3) * 8 - 8 } };
  });
  return (
    <LogoAssembly
      trigger={trigger}
      label={label}
      deps={deps}
      aspect={A.aip.size[0] / A.aip.size[1]}
      full={asset("/brand/aip.png")}
      layers={layers}
      range={range}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Device showcase: one frame carries SADA (phone) into GROW (browser)  */
/* ------------------------------------------------------------------ */

export const PROJECT_SCREENS = {
  /** Add authentic SADA app screenshots here (files in /public/projects/sada/). Empty → the frame shows the official logo only. */
  sada: [] as string[],
  grow: asset('/projects/grow/home.webp'),
  growCards: [asset('/projects/grow/card-me.webp'), asset('/projects/grow/card-edu.webp'), asset('/projects/grow/card-folio.webp')],
};

/** Card positions in the GROW screenshot (fractions of 1198×874) — the lifted cards start exactly where they live. */
const CARD_BOX = [
  [812 / 1198, 432 / 874, 346 / 1198, 442 / 874],
  [442 / 1198, 432 / 874, 346 / 1198, 442 / 874],
  [72 / 1198, 432 / 874, 346 / 1198, 442 / 874],
];

export function DeviceShowcase({ trigger, labels, cardNames, note, deps }: {
  trigger: RefObject<HTMLElement | null>;
  labels: string[];
  cardNames: string[];
  note: string;
  deps: unknown[];
}) {
  useStageTimeline(
    trigger,
    (tl, q) => {
      const vh = () => window.innerHeight;
      const colW = () => (q('.dv-stage')[0] as HTMLElement)?.clientWidth || 560;
      const phoneH = () => Math.min(vh() * 0.66, 620);
      const browserW = () => Math.min(colW() * 0.98, 720);
      // 0 — SADA logo plate rises into a phone
      tl.fromTo(q('.dv-frame'), { opacity: 0, rotateX: 18, rotateY: -16, y: 80 }, { opacity: 1, rotateX: 6, rotateY: -10, y: 0, duration: 0.1 }, 0.02);
      tl.set(q('.dv-frame'), { width: () => phoneH() * 0.49, height: () => phoneH(), borderRadius: 38 }, 0);
      // smart-park layer: map line, AR ring, service markers — one per feature
      q('.dv-call').forEach((c, i) => {
        tl.fromTo(c, { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.03 }, 0.12 + i * 0.05);
        tl.to(c, { opacity: 0.32, duration: 0.03 }, 0.17 + i * 0.05);
      });
      tl.fromTo(q('.dv-map path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.2 }, 0.1);
      tl.to(q('.dv-frame'), { rotateY: 8, rotateX: 4, duration: 0.2 }, 0.12);
      // 1 — the shared frame transforms: phone → browser (SADA → GROW)
      tl.to(q('.dv-sada'), { opacity: 0, duration: 0.04 }, 0.4);
      tl.to(q('.dv-calls, .dv-map'), { opacity: 0, duration: 0.04 }, 0.38);
      tl.to(q('.dv-frame'), { width: () => browserW(), height: () => browserW() * (874 / 1198) + 30, borderRadius: 14, rotateY: -14, rotateX: 8, duration: 0.1, ease: 'power2.inOut' }, 0.42);
      tl.fromTo(q('.dv-chrome'), { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.48);
      tl.fromTo(q('.dv-grow'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.5);
      tl.to(q('.dv-frame'), { rotateY: -4, rotateX: 3, duration: 0.14 }, 0.56);
      // 2 — the three experiences lift out of the real interface, in depth
      q('.dv-card').forEach((c, i) => {
        tl.fromTo(c, { opacity: 0, z: 0, y: 0 }, { opacity: 1, z: 70 + i * 10, y: -14, duration: 0.05 }, 0.7 + i * 0.07);
        tl.fromTo(q('.dv-cardname')[i], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.04 }, 0.72 + i * 0.07);
      });
      tl.to(q('.dv-frame'), { rotateY: 6, rotateX: 6, duration: 0.2 }, 0.78);
      tl.to({}, { duration: 0.02 }, 1);
    },
    deps,
    { start: 'top top', end: 'bottom bottom', scrub: 0.8 },
  );
  return (
    <div className="dv-stage">
      <div className="dv-scene">
        <div className="dv-frame">
          <div className="dv-chrome" aria-hidden="true">
            <i /> <i /> <i />
          </div>
          <div className="dv-screen">
            <div className="dv-sada">
              {PROJECT_SCREENS.sada.length ? (
                <img src={PROJECT_SCREENS.sada[0]} alt="" />
              ) : (
                <div className="dv-splash">
                  <img src={asset("/brand/sada.png")} alt="" />
                </div>
              )}
            </div>
            <div className="dv-grow">
              <img src={PROJECT_SCREENS.grow} alt="" />
              {PROJECT_SCREENS.growCards.map((src, i) => (
                <img
                  key={src}
                  className="dv-card"
                  src={src}
                  alt=""
                  style={{ left: `${CARD_BOX[i][0] * 100}%`, top: `${CARD_BOX[i][1] * 100}%`, width: `${CARD_BOX[i][2] * 100}%`, height: `${CARD_BOX[i][3] * 100}%` }}
                />
              ))}
            </div>
          </div>
        </div>
        <svg className="dv-map" viewBox="0 0 400 400" aria-hidden="true">
          <path pathLength={1} d="M20 330 C 90 280, 120 340, 190 290 S 300 200, 380 230" />
          <path pathLength={1} d="M40 80 C 110 120, 160 60, 230 100 S 330 160, 370 110" />
        </svg>
        <ol className="dv-calls" aria-hidden="true">
          {labels.map((l, i) => (
            <li className="dv-call" key={l} style={{ ['--i' as string]: i }}>
              <span className="dv-pin" />
              {l}
            </li>
          ))}
        </ol>
        <ol className="dv-cardnames" aria-hidden="true">
          {cardNames.map((n) => (
            <li className="dv-cardname" key={n} dir="ltr">
              {n}
            </li>
          ))}
        </ol>
      </div>
      <p className="dv-note">{note}</p>
    </div>
  );
}
