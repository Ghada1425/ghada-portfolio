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

/** The projects' own screenshots, in the order their showcases present them. */
/** The public GROW website. */
export const GROW_URL = 'https://grow-production-c56c29cc.up.railway.app/';

export const PROJECT_SCREENS = {
  sada: ['signup', 'home', 'live'].map((n) => asset(`/projects/sada/${n}.webp`)),
  grow: ['landing', 'paths', 'archetypes', 'folio'].map((n) => asset(`/projects/grow/${n}.webp`)),
};
