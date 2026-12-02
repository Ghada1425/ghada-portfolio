import { useRef } from 'react';
import { useStageTimeline, prefersReduced, whenNear } from '../hooks/scroll';
import { PointRenderer, rng, lathe, torus, tube, disc, box, scatter, fit, buildMesh, type Cloud, type Mesh, type V3 } from './PointCloud';

/**
 * Three recognitions as generative digital sculptures. Each one follows the same scroll-driven
 * progression, and reverses exactly when scrolling back:
 *   scattered nodes → a network of connections → nodes travel into the award's outline
 *   → the outline closes and a faint metallic body appears → a soft pass of champagne light.
 * Shapes are built from sampled outlines, so the result is a recognisable trophy, medal and
 * obelisk rather than a particle cloud.
 */
type M = { n: string; t: string; d: string };
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** triangle surface (barycentric) */
function tri(a: V3, b: V3, c: V3, n: number, r: () => number): Cloud {
  return Array.from({ length: n }, () => {
    let u = r(), v = r();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    return [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v] as V3;
  });
}

function shapeFor(i: number, n: number): Cloud {
  const r = rng(101 + i * 13);
  const k = (f: number) => Math.round(n * f);
  if (i === 0) {
    // first place — a cup with two handles on a stepped base
    return fit(
      [
        ...lathe(
          [
            [0.95, 0.5], [0.88, 0.52], [0.62, 0.47], [0.38, 0.33], [0.2, 0.15], [0.1, 0.07],
            [-0.28, 0.06], [-0.34, 0.2], [-0.42, 0.2], [-0.46, 0.34], [-0.72, 0.34], [-0.74, 0.02],
          ],
          k(0.84),
          r,
        ),
        ...torus(0.2, 0.03, k(0.08), r, [0.52, 0.56, 0], 'z', Math.PI * 1.1, -Math.PI * 0.55),
        ...torus(0.2, 0.03, k(0.08), r, [-0.52, 0.56, 0], 'z', Math.PI * 1.1, Math.PI * 0.45),
      ],
      n,
      r,
    );
  }
  if (i === 1) {
    // academic distinction — a medal hanging from its ribbon
    return fit(
      [
        ...torus(0.46, 0.05, k(0.34), r, [0, -0.3, 0], 'z'),
        ...disc(0.4, k(0.3), r, [0, -0.3, 0], 0.06),
        ...torus(0.26, 0.025, k(0.08), r, [0, -0.3, 0.03], 'z'),
        ...tube([[-0.3, 0.98, 0], [-0.06, 0.18, 0]], 0.07, k(0.13), r),
        ...tube([[0.3, 0.98, 0], [0.06, 0.18, 0]], 0.07, k(0.13), r),
        ...torus(0.07, 0.02, k(0.02), r, [0, 0.16, 0], 'z'),
      ],
      n,
      r,
    );
  }
  // fifth place — a faceted obelisk on a plinth
  const apex: V3 = [0, 0.98, 0];
  const b0: V3 = [-0.2, -0.42, -0.2], b1: V3 = [0.2, -0.42, -0.2], b2: V3 = [0.2, -0.42, 0.2], b3: V3 = [-0.2, -0.42, 0.2];
  return fit(
    [
      ...tri(apex, b0, b1, k(0.17), r),
      ...tri(apex, b1, b2, k(0.17), r),
      ...tri(apex, b2, b3, k(0.17), r),
      ...tri(apex, b3, b0, k(0.17), r),
      ...box([-0.42, -0.74, -0.42], [0.42, -0.42, 0.42], k(0.32), r),
    ],
    n,
    r,
  );
}

/** one award: a canvas whose points gather into the award's form as t goes 0 → 1 */
function Sculpture({ idx }: { idx: number }) {
  return <canvas className="tro-canvas" data-idx={idx} aria-hidden="true" />;
}

type Rig = { c: HTMLCanvasElement; form: { R: PointRenderer; from: Cloud; to: Cloud; mesh: Mesh } | null; t: number; idle: number };
/** the costly part, done once when the awards come near */
function prepare(g: Rig) {
  const c = g.c;
  const idx = Number(c.dataset.idx);
  const n = window.innerWidth < 640 ? 1100 : 1700;
  const R = new PointRenderer(c, n, 7 + idx);
  R.resize();
  const r = rng(55 + idx);
  const to = shapeFor(idx, n);
  g.form = { R, from: fit(scatter(n, r, 1.2, 1.2, 0.8), n, r), to, mesh: buildMesh(to, n < 1500 ? 420 : 640, 2, 0.24) };
}
function drawRig(g: Rig) {
  const f = g.form;
  if (!f) return;
  const k = smooth(0.08, 0.72, g.t);
  // a gentle sway, never edge-on: flat forms (the medal) always face the viewer
  const yaw = (g.t - 0.5) * 0.6 + Math.sin(g.idle) * 0.3;
  const scale = Math.min(f.R.w * 0.42, f.R.h * 0.44);
  f.R.draw(f.from, f.to, k, { yaw, pitch: 0.16, scale, cy: f.R.h * 0.52, alpha: smooth(0, 0.12, g.t) * (0.85 + 0.25 * smooth(0.75, 0.95, g.t)) }, undefined, f.mesh);
}

export default function Trophies({ items, label }: { items: M[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStageTimeline(
    ref,
    (tl, q) => {
      const canvases = q('.tro-canvas') as unknown as HTMLCanvasElement[];
      const texts = q('.tro-text');
      const rigs: Rig[] = canvases.map((c) => ({ c, form: null, t: 0, idle: 0 }));
      const cancel = canvases[0] ? whenNear(canvases[0], () => rigs.forEach((g) => (prepare(g), drawRig(g)))) : () => undefined;
      if (prefersReduced()) {
        rigs.forEach((g) => {
          g.t = 1;
          drawRig(g);
        });
        tl.set(texts, { opacity: 1 });
        return cancel;
      }
      rigs.forEach((g, i) => {
        const o = { t: 0 };
        tl.to(o, { t: 1, duration: 0.6, ease: 'none', onUpdate: () => ((g.t = o.t), drawRig(g)) }, i * 0.2);
        // the title arrives once its award has formed
        tl.fromTo(texts[i], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.12 }, i * 0.2 + 0.44);
      });
      // a very slow idle turn while the awards are on screen, and crisp redraws on resize
      let raf = 0, vis = false, last = 0;
      const loop = (now: number) => {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        rigs.forEach((g) => {
          if (g.t > 0.7) g.idle += dt * 0.5;
          drawRig(g);
        });
        raf = vis ? requestAnimationFrame(loop) : 0;
      };
      const host = canvases[0]?.closest('.tros');
      const io = new IntersectionObserver(([e]) => {
        vis = e.isIntersecting;
        if (vis && !raf) {
          last = 0;
          raf = requestAnimationFrame(loop);
        }
      });
      if (host) io.observe(host);
      const ro = new ResizeObserver(() => rigs.forEach((g) => (g.form?.R.resize(), drawRig(g))));
      canvases.forEach((c) => ro.observe(c));
      return () => {
        cancel();
        io.disconnect();
        ro.disconnect();
        cancelAnimationFrame(raf);
      };
    },
    [items],
    { start: 'top 88%', end: 'bottom 62%' },
  );

  return (
    <div className="tros" ref={ref} role="list" aria-label={label}>
      {items.slice(0, 3).map((m, i) => (
        <article className="tro" role="listitem" key={m.n}>
          <div className="tro-stage">
            <Sculpture idx={i} />
          </div>
          <div className="tro-text">
            <p className="tro-n">{m.n}</p>
            <h4 className="tro-t">{m.t}</h4>
            <p className="tro-d">{m.d}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
