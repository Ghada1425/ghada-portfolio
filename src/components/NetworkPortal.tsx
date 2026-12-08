import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../world/store';

/**
 * THE OPENING — a quiet, intelligent network that becomes a portal.
 *
 * At first the name stands alone, and behind it, softly, a network: small luminous nodes joined by delicate
 * connections that sway as they drift, now and then a signal travelling along one of them. Four slightly larger nodes
 * are its hubs, each with the nodes nearest it as its own cluster. No words: the motion carries the idea.
 *
 * Scrolling gathers it, cluster by cluster, in the order of the process: the nodes leave their drift and settle
 * around the name into an ordered circular lattice, three fine rings deep. When the last cluster is in place, light
 * traces round it and the camera passes inward, into the next chapter.
 *
 * Everything is points and lines: two small shaders, a few hundred segments a frame, nothing downloaded. Positions
 * are a pure function of time and scroll, so scrolling back plays it backwards.
 */
export type HaloDrive = { p: number };

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;

const PIECES = 4; // the four stages
const RING = 1.45; // the lattice's middle ring
const ROW = 0.2; // the distance between its three rings
const OUTER = RING + ROW + 0.12; // its outer edge, nodes included

/* ------------------------------------------------------------------ */
/* the network                                                          */
/* ------------------------------------------------------------------ */

type V3 = [number, number, number];
type Look = { mobile: boolean; reduced: boolean };

/**
 * Where the four hubs rest: at the edges, each in its own quarter of the frame — x right and y up as fractions of
 * the half-screen measured from the name, and a depth.
 */
const HUBS_WIDE: V3[] = [
  [0.72, 0.46, -0.6],
  [-0.7, 0.5, -1.2],
  [-0.82, -0.22, 0.3],
  [0.7, -0.5, -1],
];
const HUBS_TALL: V3[] = [
  [0.5, 0.58, -0.8],
  [-0.52, 0.5, -1.4],
  [-0.58, -0.88, 0.2],
  [0.52, -0.84, -1],
];

/** the quote's line at rest (y band, and how far right it reaches), in the same fractions: the network keeps clear */
const QUOTE_WIDE = { y0: -0.97, y1: -0.66, x1: 0.5 };
const QUOTE_TALL = { y0: -0.76, y1: -0.48, x1: 1.1 };

type Node = { k: number; hub: boolean; rest: V3; ph: V3; sp: V3; ang: number; row: number; size: number; lag: number };

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** four hubs, and around each a cluster: the nodes in its quarter of the frame, clear of the name's own space */
function buildNetwork(tall: boolean, count: number): Node[] {
  const r = rng(tall ? 71 : 37);
  const nodes: Node[] = [];
  const room: [number, number] = tall ? [0.66, 0.3] : [0.34, 0.36];
  (tall ? HUBS_TALL : HUBS_WIDE).forEach((h, k) =>
    nodes.push({ k, hub: true, rest: h, ph: [r() * TAU, r() * TAU, r() * TAU], sp: [0.1 + r() * 0.05, 0.09 + r() * 0.05, 0.1 + r() * 0.05], ang: 0, row: 1, size: 2.1, lag: 0.5 }),
  );
  while (nodes.length < count) {
    const x = (r() * 2 - 1) * 1.04, y = (r() * 2 - 1) * 1.04;
    if ((x / room[0]) ** 2 + (y / room[1]) ** 2 < 1) continue;
    const q = tall ? QUOTE_TALL : QUOTE_WIDE;
    if (y > q.y0 && y < q.y1 && x < q.x1 && r() < 0.88) continue;
    const a = (Math.atan2(y, x) + TAU) % TAU;
    nodes.push({
      k: Math.floor(a / (TAU / PIECES)) % PIECES,
      hub: false,
      rest: [x, y, -2.6 + r() * 3.4],
      ph: [r() * TAU, r() * TAU, r() * TAU],
      sp: [0.07 + r() * 0.08, 0.06 + r() * 0.08, 0.05 + r() * 0.07],
      ang: a,
      row: 0,
      size: 0.55 + r() * 0.6,
      lag: r(),
    });
  }
  // each cluster's place on the lattice: its quarter of the circle, in the order its nodes lie around the name,
  // spread across three fine rings
  for (let k = 0; k < PIECES; k++) {
    const own = nodes.filter((n) => n.k === k && !n.hub).sort((a, b) => a.ang - b.ang);
    own.forEach((n, j) => {
      n.ang = (k + (j + 0.5) / own.length) * (TAU / PIECES);
      n.row = j % 3;
    });
    nodes.find((n) => n.k === k && n.hub)!.ang = (k + 0.5) * (TAU / PIECES);
  }
  return nodes;
}

const NODE_VS = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
uniform float uScale;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
  vAlpha = aAlpha;
}`;
// a soft node in the particle colour (#EAE0D4): a faint, close glow round a clear, small centre
const NODE_FS = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float body = exp(-d * d * 4.5);
  float core = smoothstep(0.26, 0.0, d);
  vec3 col = vec3(0.918, 0.878, 0.831);
  gl_FragColor = vec4(col * (body * 0.26 + core * 0.8) * vAlpha, 1.0);
}`;
const LINE_VS = /* glsl */ `
attribute float aAlpha;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const LINE_FS = /* glsl */ `
varying float vAlpha;
void main() {
  gl_FragColor = vec4(vec3(0.690, 0.651, 0.616) * vAlpha, 1.0); // #B0A69D
}`;

const MAXSEG = 720; // connections drawn per frame, at most
const SUB = 4; // each one drawn as a gently bowed curve of this many pieces
const SIGNALS = 7;

function Network({ drive, look }: { drive: HaloDrive; look: Look }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const tall = size.width < size.height;
  const count = look.mobile ? 112 : 172;
  const nodes = useMemo(() => buildNetwork(tall, count), [tall, count]);

  const parts = useMemo(() => {
    const attr = (n: number, k: number) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
    const pts = new THREE.BufferGeometry();
    pts.setAttribute('position', attr(nodes.length, 3));
    pts.setAttribute('aSize', attr(nodes.length, 1));
    pts.setAttribute('aAlpha', attr(nodes.length, 1));
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', attr(MAXSEG * SUB * 2, 3));
    lines.setAttribute('aAlpha', attr(MAXSEG * SUB * 2, 1));
    const sig = new THREE.BufferGeometry();
    sig.setAttribute('position', attr(SIGNALS, 3));
    sig.setAttribute('aSize', attr(SIGNALS, 1));
    sig.setAttribute('aAlpha', attr(SIGNALS, 1));
    return { pts, lines, sig, P: new Float32Array(nodes.length * 3), A: new Float32Array(nodes.length) };
  }, [nodes]);
  useEffect(() => () => [parts.pts, parts.lines, parts.sig].forEach((g) => g.dispose()), [parts]);
  const mats = useMemo(() => {
    const common = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
    return {
      node: new THREE.ShaderMaterial({ ...common, vertexShader: NODE_VS, fragmentShader: NODE_FS, uniforms: { uScale: { value: 1 } } }),
      line: new THREE.ShaderMaterial({ ...common, vertexShader: LINE_VS, fragmentShader: LINE_FS }),
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  // where the Arabic name actually sits, and where the header ends, as fractions of the stage: the portal is centred
  // on the name and sized to fit between the header and the quote, on any screen
  const place = useRef({ name: 0.47, header: 0.09 });
  useEffect(() => {
    const read = () => {
      const stage = gl.domElement.getBoundingClientRect();
      const name = document.querySelector('.op-id .wordmark')?.getBoundingClientRect();
      const header = document.querySelector('.hdr')?.getBoundingClientRect();
      if (!stage.height || !name || !name.height) return;
      place.current.name = (name.top + name.height / 2 - stage.top) / stage.height;
      if (header) place.current.header = Math.max(0, header.bottom - stage.top) / stage.height;
    };
    read();
    const ro = new ResizeObserver(read);
    const el = document.querySelector('.op-id .wordmark');
    if (el) ro.observe(el);
    ro.observe(gl.domElement);
    document.fonts?.ready.then(read);
    const late = window.setTimeout(read, 1200);
    return () => {
      ro.disconnect();
      window.clearTimeout(late);
    };
  }, [gl]);

  const stage = useMemo(() => new Float32Array(PIECES), []);
  const shared = useRef({ y: -1, r: -1 });

  useFrame((state) => {
    const { P, A } = parts;
    const t = look.reduced ? 18 : state.clock.elapsedTime;
    const p = look.reduced ? 0 : clamp(drive.p);
    const born = look.reduced ? 1 : ease(smooth(0.2, 2.8, t));
    // the four stages unfold between 2% and 62% of the section's scroll (this drive spans 0–97%), each cluster in its
    // quarter of that span — the same span the quote travels — and the portal is whole as the last one lands
    const quote = clamp((0.97 * p - 0.02) / 0.6);
    const whole = ease(smooth(0.62, 0.7, p));
    const through = ease(smooth(0.76, 1, p));
    for (let k = 0; k < PIECES; k++) stage[k] = look.reduced ? 0 : ease(smooth(k * 0.2, 0.4 + k * 0.2, quote));

    // the camera: the portal's outer edge clear of the header (with room for the dial), within the width, never more
    // than a third of the height; it stands where the lattice has exactly that size, then passes through it
    const at = place.current;
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const low = size.height < 500;
    const fit = low ? Math.min(0.45 * size.width, 0.44 * size.height) : Math.max(60, Math.min((at.name - at.header) * size.height - 34, 0.45 * size.width, 0.28 * size.height));
    const framed = (OUTER * (size.height / 2)) / (fit * tanY);
    const rest = framed * 1.1;
    const near = ease(smooth(0.2, 0.66, p));
    camera.position.set(world.pointer.x * 0.12 * (look.mobile ? 0 : 1), -world.pointer.y * 0.08 * (look.mobile ? 0 : 1), mix(mix(rest, framed, near), -1.6, through));
    camera.lookAt(0, 0, -10);
    camera.setViewOffset(size.width, size.height, 0, (0.5 - at.name) * size.height, size.width, size.height);
    camera.updateProjectionMatrix();
    // the words that appear inside the portal are centred on it, and sized to its clear inner ring (as it stands
    // before the camera closes in, the smaller of the two)
    const cy = Math.round(at.name * size.height), cr = Math.round(fit * ((RING - ROW) / OUTER) / 1.1 - 8);
    if (cy !== shared.current.y || cr !== shared.current.r) {
      const host = gl.domElement.closest('.op-stage') as HTMLElement | null;
      host?.style.setProperty('--portal-y', `${cy}px`);
      host?.style.setProperty('--portal-r', `${cr}px`);
      shared.current = { y: cy, r: cr };
    }

    // the nodes: drifting at rest, each settling onto its place in the lattice as its cluster gathers
    const FH = rest * tanY, FW = FH * (size.width / size.height);
    const spin = t * 0.035 * whole;
    const pos = parts.pts.attributes.position.array as Float32Array;
    const sz = parts.pts.attributes.aSize.array as Float32Array;
    const al = parts.pts.attributes.aAlpha.array as Float32Array;
    nodes.forEach((n, i) => {
      const s = stage[n.k];
      const a = n.hub ? s : ease(clamp((s - n.lag * 0.35) / 0.65));
      A[i] = a;
      const depth = (rest - n.rest[2]) / rest; // keeps a node where it belongs on screen, whatever its depth
      const drift = 0.17 * (1 - a);
      const rx = n.rest[0] * FW * depth + drift * (Math.sin(t * n.sp[0] + n.ph[0]) + 0.4 * Math.sin(t * n.sp[0] * 2.3 + n.ph[1]));
      const ry = n.rest[1] * FH * depth + drift * (Math.sin(t * n.sp[1] + n.ph[1]) + 0.4 * Math.sin(t * n.sp[1] * 2.1 + n.ph[2]));
      const rz = n.rest[2] + 0.3 * (1 - a) * Math.sin(t * n.sp[2] + n.ph[2]);
      const ang = n.ang + spin, rad = RING + (n.row - 1) * ROW + 0.012 * Math.sin(t * 0.8 + n.ph[0]);
      const tx = Math.cos(ang) * rad, ty = Math.sin(ang) * rad, tz = (n.row - 1) * 0.07 + 0.025 * Math.sin(t * 0.6 + n.ph[1]);
      const lift = Math.sin(Math.PI * a) * 0.55; // a short arc towards the viewer on the way
      P[i * 3] = mix(rx, tx, a);
      P[i * 3 + 1] = mix(ry, ty, a);
      P[i * 3 + 2] = mix(rz, tz, a) + lift;
      pos.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], i * 3);
      sz[i] = n.size * (n.hub ? 1 : mix(1, 1.15, a));
      const far = smooth(-2.8, 0.8, n.rest[2]); // nearer nodes a little brighter
      al[i] = born * (n.hub ? 1 : mix(0.42 + 0.38 * far, 0.85, a));
    });
    parts.pts.attributes.position.needsUpdate = parts.pts.attributes.aSize.needsUpdate = parts.pts.attributes.aAlpha.needsUpdate = true;
    mats.node.uniforms.uScale.value = (size.height / 2 / tanY) * Math.min(2, window.devicePixelRatio || 1) * (look.mobile ? 0.085 : 0.075);

    // the connections: between near nodes, gently bowed and swaying; a hub reaches further into its own cluster.
    // At rest they thin out around the name; once gathered, only lattice neighbours remain, in order
    const lp = parts.lines.attributes.position.array as Float32Array;
    const la = parts.lines.attributes.aAlpha.array as Float32Array;
    const room = tall ? [0.7, 0.34] : [0.4, 0.42];
    let seg = 0;
    outer: for (let i = 0; i < nodes.length; i++) {
      const xi = P[i * 3], yi = P[i * 3 + 1], zi = P[i * 3 + 2];
      for (let j = i + 1; j < nodes.length; j++) {
        const f = Math.min(A[i], A[j]);
        const kin = nodes[i].k === nodes[j].k && (nodes[i].hub || nodes[j].hub);
        const reach = mix(kin ? 1.55 : 1.1, 0.36, f);
        const dx = P[j * 3] - xi, dy = P[j * 3 + 1] - yi, dz = P[j * 3 + 2] - zi;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2);
        let alpha = (1 - d / reach) ** 1.4 * mix(kin ? 0.3 : 0.26, 0.5, f) * born;
        const cx = (xi + dx / 2) / FW, cy = (yi + dy / 2) / FH;
        const mx = cx / room[0], my = cy / room[1];
        const qb = tall ? QUOTE_TALL : QUOTE_WIDE;
        const onQuote = cx < qb.x1 ? smooth(qb.y0 - 0.06, qb.y0 + 0.06, cy) * (1 - smooth(qb.y1 - 0.06, qb.y1 + 0.06, cy)) : 0;
        alpha *= mix(smooth(0.75, 1.35, mx * mx + my * my) * (1 - 0.8 * onQuote), 1, f);
        if (alpha < 0.012) continue;
        // a gentle bow, sideways to the connection, swaying slowly
        const inv = 1 / (Math.hypot(dx, dy) || 1);
        const bow = 0.09 * d * Math.sin(t * 0.45 + i * 0.7 + j * 0.31) * (1 - 0.85 * f);
        const px = -dy * inv * bow, py = dx * inv * bow;
        for (let q = 0; q < SUB; q++) {
          for (const u of [q / SUB, (q + 1) / SUB]) {
            const b = Math.sin(Math.PI * u), o = (seg * SUB * 2 + q * 2 + (u === q / SUB ? 0 : 1)) * 3;
            lp[o] = xi + dx * u + px * b;
            lp[o + 1] = yi + dy * u + py * b;
            lp[o + 2] = zi + dz * u;
            la[o / 3] = alpha;
          }
        }
        if (++seg >= MAXSEG) break outer;
      }
    }
    parts.lines.setDrawRange(0, seg * SUB * 2);
    parts.lines.attributes.position.needsUpdate = parts.lines.attributes.aAlpha.needsUpdate = true;

    // signals: now and then a soft spark travels from a node to its nearest neighbour; they rest once the portal forms
    const sp = parts.sig.attributes.position.array as Float32Array;
    const ss = parts.sig.attributes.aSize.array as Float32Array;
    const sa = parts.sig.attributes.aAlpha.array as Float32Array;
    for (let s = 0; s < SIGNALS; s++) {
      const period = 2.4 + (s % 3) * 0.7, tt = t / period + s * 0.37, cycle = Math.floor(tt), u = tt - cycle;
      const i = Math.floor(Math.abs(Math.sin(cycle * 12.9898 + s * 78.233) * 43758.5453) % nodes.length);
      let j = -1, best = 1e9;
      for (let m = 0; m < nodes.length; m++) {
        if (m === i) continue;
        const e = (P[m * 3] - P[i * 3]) ** 2 + (P[m * 3 + 1] - P[i * 3 + 1]) ** 2 + (P[m * 3 + 2] - P[i * 3 + 2]) ** 2;
        if (e < best) {
          best = e;
          j = m;
        }
      }
      const e = ease(u);
      sp.set([mix(P[i * 3], P[j * 3], e), mix(P[i * 3 + 1], P[j * 3 + 1], e), mix(P[i * 3 + 2], P[j * 3 + 2], e)], s * 3);
      ss[s] = 1.2;
      sa[s] = look.reduced ? 0 : Math.sin(Math.PI * u) * 0.85 * born * (1 - whole);
    }
    parts.sig.attributes.position.needsUpdate = parts.sig.attributes.aSize.needsUpdate = parts.sig.attributes.aAlpha.needsUpdate = true;

  });

  return (
    <group>
      <lineSegments geometry={parts.lines} material={mats.line} frustumCulled={false} />
      <points geometry={parts.pts} material={mats.node} frustumCulled={false} />
      <points geometry={parts.sig} material={mats.node} frustumCulled={false} />
    </group>
  );
}

/**
 * A fine line of light far behind the lattice, round the name, with barely any glow, traced round as
 * the portal closes; the rest of the page stays espresso.
 */
function Backlight({ drive, reduced }: { drive: HaloDrive; reduced: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uRing: { value: 0.27 }, uDraw: { value: 0 }, uShow: { value: 0 } },
        extensions: { derivatives: true } as never,
        vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */ `
          varying vec2 vU;
          uniform float uTime, uRing, uDraw, uShow;
          void main() {
            float r = length(vU);
            float a = atan(vU.y, vU.x);
            float breathe = 0.85 + 0.15 * sin(a * 2.0 + uTime * 0.16) * sin(a * 3.0 - uTime * 0.11);
            float px = fwidth(r);
            float line = 1.0 - smoothstep(0.0028, 0.0028 + px * 1.5, abs(r - uRing));
            float glow = exp(-pow((r - uRing) / 0.03, 2.0));
            // drawn round from the top as the portal closes
            float sweep = mod(1.5707963 - a + 6.2831853, 6.2831853) / 6.2831853;
            float drawn = smoothstep(uDraw, uDraw - 0.14, sweep) * uShow; // a soft leading end
            line *= drawn; glow *= drawn;
            // a fine line in the particle colour, with only a breath of the connection colour round it
            vec3 col = vec3(0.918, 0.878, 0.831) * line * 0.24 * breathe + vec3(0.690, 0.651, 0.616) * glow * 0.035;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );
  useFrame((s) => {
    const p = reduced ? 0 : clamp(drive.p);
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    mat.uniforms.uDraw.value = mix(0, 1.15, ease(smooth(0.6, 0.72, p)));
    mat.uniforms.uShow.value = smooth(0.58, 0.64, p);
  });
  return (
    <mesh position={[0, 0, -5]} material={mat}>
      <planeGeometry args={[16, 16]} />
    </mesh>
  );
}

/** draw only while the opening can be seen */
function Pace({ host, reduced }: { host: React.RefObject<HTMLDivElement | null>; reduced: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // the section's scrubbed timeline sets this wrapper's opacity, and keeps easing it after the last scroll event,
    // so it is watched every frame while the opening is on screen (a style read, nothing more)
    let seen = true, raf = 0, last = '';
    const update = () => {
      const o = el.style.opacity;
      // while the opening is fully opaque and on screen, the page's world canvas behind it is hidden anyway
      world.covered = seen && (o === '' || Number(o) >= 0.999);
      const loop = seen && !document.hidden && o !== '0' ? 'always' : 'never';
      if (!reduced && loop !== last) setFrameloop((last = loop));
    };
    const watch = () => {
      update();
      raf = seen ? requestAnimationFrame(watch) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf) watch();
      else update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      cancelAnimationFrame(raf);
      world.covered = false;
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [host, reduced, setFrameloop]);
  return null;
}

export default function NetworkPortal({ drive }: { drive: HaloDrive }) {
  const host = useRef<HTMLDivElement>(null);
  const [look] = useState<Look>(() => ({
    mobile: window.matchMedia('(max-width: 760px), (pointer: coarse)').matches,
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));

  return (
    <div ref={host} className="mind halo" aria-hidden="true">
      <Canvas
        dpr={Math.min(2, window.devicePixelRatio || 1)}
        frameloop={look.reduced ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ fov: look.mobile && window.innerWidth < window.innerHeight ? 46 : 30, near: 0.1, far: 60, position: [0, 0, 9] }}
      >
        <color attach="background" args={['#241c18']} />
        <Pace host={host} reduced={look.reduced} />
        <Backlight drive={drive} reduced={look.reduced} />
        <Network drive={drive} look={look} />
      </Canvas>
    </div>
  );
}
