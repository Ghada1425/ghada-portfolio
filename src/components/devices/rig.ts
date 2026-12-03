import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * The two featured devices, modelled in three.js and driven by a single scroll value:
 * They are the opening image of their projects: `enter` (0→1) brings the device out of the shade while the
 * section arrives, `p` (0→1) then moves through its real screens.
 *   SADA — three titanium phones; each real screen turns into focus while the others wait in the shade
 *   GROW — a champagne laptop that opens with the scroll; its page scrolls through the real screens and
 *          the real interface cards lift off the glass
 * Screens are the project's own screenshots. They are only *lit* (a warm, lower light), never redrawn.
 */

export type RigOptions = { kind: 'sada' | 'grow'; screens: string[]; rtl: boolean; reduced: boolean; onReady?: () => void };
export type Rig = { set: (p: number, enter: number) => void; layout: (rtl: boolean) => void; visible: (v: boolean) => void; dispose: () => void };

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** a longer, softer start and finish than `smooth` — used for every change of screen */
const glide = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** scroll → { seg, local, value }: each screen holds for most of its share, then turns into the next */
export const HOLD = 0.58;
export function stepAt(p: number, n: number) {
  const u = clamp(p) * n;
  const seg = Math.min(n - 1, Math.floor(u));
  const local = Math.min(1, u - seg);
  return { seg, local, value: Math.min(n - 1, seg + (seg < n - 1 ? glide(HOLD, 1, local) : 0)) };
}

/** 0 while a screen rests, 1 in the middle of the change */
const turn = (value: number) => Math.sin((value - Math.floor(value)) * Math.PI);

/* ------------------------------------------------------------------ */
/* geometry + materials                                                */
/* ------------------------------------------------------------------ */

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function slab(w: number, h: number, d: number, r: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 18,
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}

/** A lit screen: rounded corners, a warm lower light, and an optional page-scroll into the next image. */
function screenMaterial(size: [number, number], radius: number, tex: THREE.Texture | null) {
  return new THREE.ShaderMaterial({
    transparent: true,
    toneMapped: false,
    uniforms: {
      a: { value: tex }, b: { value: tex }, k: { value: 0 }, nav: { value: 0 },
      size: { value: new THREE.Vector2(size[0], size[1]) }, radius: { value: radius },
      light: { value: 1 }, alpha: { value: 1 }, gloss: { value: 0 },
      warm: { value: new THREE.Color(0.96, 0.91, 0.84) },
      rect: { value: new THREE.Vector4(0, 0, 1, 1) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D a; uniform sampler2D b; uniform float k; uniform float nav; uniform vec2 size; uniform float radius;
      uniform float light; uniform float alpha; uniform float gloss; uniform vec3 warm; uniform vec4 rect; varying vec2 vUv;
      void main(){
        vec2 q=(vUv-0.5)*size; vec2 d=abs(q)-(size*0.5-radius);
        float sd=length(max(d,0.0))+min(max(d.x,d.y),0.0)-radius;
        float m=1.0-smoothstep(-fwidth(sd),fwidth(sd)*0.5,sd);
        if(m<0.003) discard;
        vec2 uv=rect.xy+vUv*rect.zw;
        vec3 c;
        if(k<=0.0001){ c=texture2D(a,uv).rgb; }
        else {
          // the page scrolls upward into the next view; its navigation bar stays where it is
          float page=1.0-nav; float y=uv.y-k*page;
          vec3 body = y>=0.0 ? texture2D(a,vec2(uv.x,y)).rgb : texture2D(b,vec2(uv.x,y+page)).rgb;
          vec3 bar = mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,k);
          c = uv.y>1.0-nav ? bar : body;
        }
        // warm, lowered light with a gentle fall-off: the interface keeps its own colours, only dimmer
        float fall=1.0-0.1*smoothstep(0.15,0.95,length((vUv-vec2(0.42,0.66))*vec2(0.9,1.0)));
        c*=warm*light*fall;
        float band=smoothstep(0.0,0.35,vUv.x+vUv.y*0.45-0.62+gloss)*(1.0-smoothstep(0.35,0.52,vUv.x+vUv.y*0.45-0.62+gloss));
        c+=vec3(1.0,0.94,0.84)*band*0.012;
        gl_FragColor=vec4(c,m*alpha);
        #include <colorspace_fragment>
      }`,
  });
}

function loadTex(url: string, gl: THREE.WebGLRenderer, done: () => void) {
  const t = new THREE.TextureLoader().load(url, done);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/* soft shadow / glow sprite */
function blobTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ */
/* the structure around a device                                       */
/* ------------------------------------------------------------------ */

type Structure = { group: THREE.Group; set: (time: number, presence: number, p: number, turning: number, dir: number) => void };
type Fragment = { at: [number, number, number]; size: [number, number] };

/**
 * Quiet digital depth, always behind the product: a fine grid of points that lies flat while a screen is being
 * read and lets one slow wave through while the screens change, and a few empty interface outlines that slide
 * apart with the change and return to their places. Nothing glows or twinkles.
 */
function structure(fragments: Fragment[], grid: { w: number; h: number; z: number; step: number }): Structure {
  const group = new THREE.Group();
  const cols = Math.round(grid.w / grid.step) + 1, rows = Math.round(grid.h / grid.step) + 1;
  const pos = new Float32Array(cols * rows * 3);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 3;
    pos[i] = (x / (cols - 1) - 0.5) * grid.w;
    pos[i + 1] = (y / (rows - 1) - 0.5) * grid.h;
    pos[i + 2] = grid.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { a: { value: 0 }, p: { value: 0 }, turn: { value: 0 }, k: { value: 1 }, halfSize: { value: new THREE.Vector2(grid.w / 2, grid.h / 2) } },
    vertexShader: `uniform float p; uniform float turn; uniform float k; uniform vec2 halfSize; varying float vA;
      void main(){ vec3 q=position; vec2 u=q.xy/halfSize;
        float wave=sin(q.x*0.9+q.y*0.45-p*16.0);
        q.z+=wave*0.55*turn;
        vA=(1.0-smoothstep(0.35,1.0,length(u)))*(0.75+0.25*wave*turn);
        vec4 mv=modelViewMatrix*vec4(q,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.4,k/-mv.z); }`,
    fragmentShader: `uniform float a; varying float vA; void main(){ gl_FragColor=vec4(0.55,0.43,0.36,vA*a);
      #include <colorspace_fragment>
    }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = -3;
  group.add(pts);

  const frags = fragments.map((f, i) => {
    const g = new THREE.Group();
    const shape = roundRect(f.size[0], f.size[1], Math.min(f.size[0], f.size[1]) * 0.16);
    const fill = new THREE.MeshBasicMaterial({ color: '#8c6e5c', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const line = new THREE.LineBasicMaterial({ color: '#b1957f', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const plane = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), fill);
    const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints(10)), line);
    // two short lines of content, so a fragment reads as a piece of interface
    const w = f.size[0], h = f.size[1];
    const text = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([[-0.34, 0.14], [0.2, 0.14], [-0.34, -0.14], [-0.02, -0.14]].map(([x, y]) => new THREE.Vector3(x * w, y * h, 0.002))), line);
    plane.renderOrder = edge.renderOrder = text.renderOrder = -2;
    g.add(plane, edge, text);
    group.add(g);
    return { g, fill, line, f, side: Math.sign(f.at[0]) || 1, i };
  });

  return {
    group,
    set: (time, presence, p, turning, dir) => {
      group.scale.x = dir; // the same composition, mirrored for Arabic
      mat.uniforms.a.value = presence * 0.62;
      mat.uniforms.p.value = p;
      mat.uniforms.turn.value = turning;
      mat.uniforms.k.value = window.innerHeight * 0.034 * Math.min(2, window.devicePixelRatio || 1);
      const wide = window.innerWidth >= 900; // on phones the grid alone is enough
      frags.forEach(({ g, fill, line, f, side, i }) => {
        g.visible = wide;
        if (!wide) return;
        const late = smooth(0.15 + i * 0.07, 0.65 + i * 0.07, presence);
        g.position.set(
          f.at[0] + side * (turning * 0.34 + (1 - late) * 0.7),
          f.at[1] + (0.5 - p) * (0.3 + (i % 3) * 0.16) + Math.sin(time * 0.22 + i * 1.9) * 0.018,
          f.at[2] - turning * 0.4,
        );
        g.rotation.y = -side * (0.26 + turning * 0.1);
        line.opacity = late * 0.42;
        fill.opacity = late * 0.07;
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* phones (SADA)                                                       */
/* ------------------------------------------------------------------ */

function buildSada(tex: THREE.Texture[]) {
  const root = new THREE.Group();
  const SW = 2, SH = 2 * (19.5 / 9);
  const body = slab(SW + 0.2, SH + 0.2, 0.26, 0.42, 0.05);
  const metal = new THREE.MeshStandardMaterial({ color: '#8a745f', metalness: 1, roughness: 0.38, envMapIntensity: 0.6 });
  const black = new THREE.MeshStandardMaterial({ color: '#0c0908', metalness: 0.1, roughness: 0.22, envMapIntensity: 0.4 });
  const faceGeo = new THREE.ShapeGeometry(roundRect(SW + 0.1, SH + 0.1, 0.37), 18);
  const screenGeo = new THREE.PlaneGeometry(SW, SH);
  const pillGeo = new THREE.ShapeGeometry(roundRect(0.5, 0.135, 0.067), 14);
  const btn = slab(0.05, 0.42, 0.09, 0.024, 0.01);
  const shadowTex = blobTexture('rgba(6,4,3,0.7)', 'rgba(6,4,3,0)');
  const phones = tex.map((t) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(body, metal));
    const face = new THREE.Mesh(faceGeo, black);
    face.position.z = 0.131;
    g.add(face);
    const mat = screenMaterial([SW, SH], 0.31, t);
    const screen = new THREE.Mesh(screenGeo, mat);
    screen.position.z = 0.134;
    g.add(screen);
    const pill = new THREE.Mesh(pillGeo, black);
    pill.position.set(0, SH / 2 - 0.15, 0.137);
    g.add(pill);
    [[-1, 0.95], [-1, 0.42], [1, 0.66]].forEach(([sx, y], i) => {
      const b = new THREE.Mesh(btn, metal);
      b.position.set(sx * ((SW + 0.2) / 2 + 0.008), y, 0);
      if (i === 2) b.scale.y = 1.5;
      g.add(b);
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    sh.position.set(0.16, -0.3, -0.34);
    sh.renderOrder = -1;
    g.add(sh);
    root.add(g);
    return { g, mat };
  });
  const A = structure([
    { at: [-2.0, 2.15, -2.8], size: [0.9, 0.58] },
    { at: [2.95, 2.1, -3.2], size: [1.1, 0.7] },
    { at: [2.75, -2.1, -2.6], size: [0.9, 0.58] },
  ], { w: 10.4, h: 9.4, z: -4.2, step: 0.36 });
  root.add(A.group);

  /** where a phone stands when it is d places from focus */
  const slot = (d: number, spread: number) => {
    const ad = Math.abs(d), sg = Math.sign(d);
    const near = smooth(0, 1, ad), far = smooth(1, 2, ad);
    return {
      x: sg * mix(mix(0, 1.95, near), 0.95, far) * spread,
      y: mix(mix(0, 0.16, near), 0.1, far),
      z: mix(mix(0.5, -1.7, near), -3.2, far),
      ry: mix(-0.13, -sg * 0.5, near) * (ad > 1 ? 1 - far * 0.5 : 1),
      light: mix(mix(0.88, 0.2, near), 0.1, far),
      a: 1 - far * 0.6,
    };
  };
  return {
    root,
    width: 5.5, height: 5.55, narrow: 3.0, lower: 0.2,
    render: (p: number, enter: number, time: number, o: { mobile: boolean; rtl: boolean }) => {
      const n = phones.length;
      const { value, local } = stepAt(p, n);
      const inn = smooth(0.05, 1, enter);
      const dir = o.rtl ? -1 : 1;
      phones.forEach((ph, i) => {
        const s = slot(i - value, o.mobile ? 0.62 : 1);
        ph.g.position.set(s.x * dir, s.y - (1 - inn) * (1.5 + i * 0.8) + Math.sin(time * 0.32 + i * 1.7) * 0.014, s.z);
        ph.g.rotation.set(0.03 + Math.sin(time * 0.26 + i) * 0.006, s.ry * dir + (local - 0.35) * 0.08 * dir + (1 - inn) * 0.6 * dir, -0.012 * dir);
        ph.mat.uniforms.light.value = s.light * mix(0.12, 1, smooth(0.35, 1, enter));
        ph.mat.uniforms.gloss.value = (local - 0.4) * 0.5;
      });
      A.set(time, smooth(0.3, 1, enter), p, turn(value), dir);
    },
  };
}

/* ------------------------------------------------------------------ */
/* laptop (GROW)                                                       */
/* ------------------------------------------------------------------ */

/** real interface cards, as rectangles on their 1530×900 screenshots [x, y, w, h] */
const LIFTS: [number, number, number, number][][] = [
  [],
  [[60, 138, 445, 682], [542, 138, 445, 682], [1024, 138, 446, 682]],
  [[326, 422, 198, 318], [546, 422, 198, 318], [766, 422, 197, 318], [984, 422, 198, 318]],
  [[204, 416, 247, 362], [472, 416, 247, 362], [738, 416, 248, 362], [1006, 416, 248, 362]],
];

function buildGrow(tex: THREE.Texture[]) {
  const root = new THREE.Group();
  const SW = 5, SH = 5 / 1.7;
  const LW = SW + 0.2, LH = SH + 0.3, BD = 3.35;
  const alu = new THREE.MeshStandardMaterial({ color: '#7c6753', metalness: 1, roughness: 0.4, envMapIntensity: 0.42 });
  const aluDeck = new THREE.MeshStandardMaterial({ color: '#6a5746', metalness: 1, roughness: 0.5, envMapIntensity: 0.36 });
  const black = new THREE.MeshBasicMaterial({ color: '#120d0a' });
  const keyMat = new THREE.MeshStandardMaterial({ color: '#1f1712', metalness: 0, roughness: 0.85, envMapIntensity: 0.12 });

  // base (lies in xz), keyboard well, keys, trackpad
  const base = new THREE.Group();
  const deck = new THREE.Mesh(slab(LW, BD, 0.13, 0.2, 0.03), alu);
  deck.rotation.x = -Math.PI / 2;
  base.add(deck);
  const well = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(LW * 0.83, 1.36, 0.07), 8), black);
  well.rotation.x = -Math.PI / 2;
  well.position.set(0, 0.0665, -0.62);
  base.add(well);
  const cols = 14, rows = 5;
  const keys = new THREE.InstancedMesh(slab(0.265, 0.215, 0.035, 0.035, 0.008), keyMat, cols * rows);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    M.compose(new THREE.Vector3((x - (cols - 1) / 2) * 0.302, 0.082, -0.62 + (y - (rows - 1) / 2) * 0.256), Q, one);
    keys.setMatrixAt(y * cols + x, M);
  }
  base.add(keys);
  const pad = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(1.75, 1.02, 0.07), 8), aluDeck);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.0665, 0.92);
  base.add(pad);
  root.add(base);

  // lid, hinged at the back edge
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.07, -BD / 2 + 0.05);
  const lid = new THREE.Group();
  lid.position.y = LH / 2;
  const shell = new THREE.Mesh(slab(LW, LH, 0.085, 0.17, 0.02), alu);
  lid.add(shell);
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(LW - 0.05, LH - 0.05, 0.15), 14), black);
  bezel.position.z = 0.0435;
  lid.add(bezel);
  const mat = screenMaterial([SW, SH], 0.07, tex[0]);
  mat.uniforms.nav.value = 0.087;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), mat);
  screen.position.set(0, 0.05, 0.0455);
  screen.renderOrder = 1;
  lid.add(screen);
  hinge.add(lid);
  root.add(hinge);

  // cards that lift off the glass, sitting exactly on their own place in the screenshot
  const shadowTex = blobTexture('rgba(40,26,14,0.5)', 'rgba(40,26,14,0)');
  const cards = LIFTS.flatMap((set, si) => set.map((r, i) => {
    const w = (r[2] / 1530) * SW, h = (r[3] / 900) * SH;
    const x = ((r[0] + r[2] / 2) / 1530 - 0.5) * SW, y = (0.5 - (r[1] + r[3] / 2) / 900) * SH + 0.05;
    const m = screenMaterial([w, h], Math.min(w, h) * 0.055, tex[si]);
    m.uniforms.rect.value.set(r[0] / 1530, 1 - (r[1] + r[3]) / 900, r[2] / 1530, r[3] / 900);
    const g = new THREE.Group();
    g.position.set(x, y, 0.05);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
    sh.renderOrder = 2;
    g.add(sh);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    card.renderOrder = 3 + i;
    g.add(card);
    lid.add(g);
    return { si, i, n: set.length, g, m, card, sh, x, y };
  }));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 6.4), new THREE.MeshBasicMaterial({ map: blobTexture('rgba(6,4,3,0.85)', 'rgba(6,4,3,0)'), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.12, 0.1);
  floor.renderOrder = -1;
  root.add(floor);

  const A = structure([
    { at: [-1.5, 2.2, -3.4], size: [1.15, 0.7] },
    { at: [3.3, 2.0, -3.3], size: [1.3, 0.8] },
    { at: [3.45, -0.5, -2.8], size: [0.95, 0.6] },
  ], { w: 12.5, h: 9, z: -4.4, step: 0.38 });
  A.group.position.y = 1.6;
  root.add(A.group);

  return {
    root,
    width: 6.0, height: 4.7, narrow: 5.9, lower: 0,
    render: (p: number, enter: number, time: number, o: { mobile: boolean; rtl: boolean }) => {
      const n = tex.length;
      const { seg, local, value } = stepAt(p, n);
      const dir = o.rtl ? -1 : 1;
      // the lid lifts while the section arrives and finishes opening as it settles
      const open = smooth(0.15, 1, enter) * 0.9 + smooth(0, 0.06, p) * 0.1;
      // closed = flat on the deck (π/2); open = leaning back a little
      hinge.rotation.x = mix(Math.PI / 2 - 0.12, -0.2, open);
      const k = value - Math.floor(value);
      const ia = Math.floor(value), ib = Math.min(n - 1, ia + 1);
      mat.uniforms.a.value = tex[ia];
      mat.uniforms.b.value = tex[ib];
      mat.uniforms.k.value = ia === ib ? 0 : k;
      const lifting = glide(0.04, 0.3, local) * (seg < n - 1 ? 1 - glide(HOLD - 0.2, HOLD, local) : 1);
      const lifted = LIFTS[seg].length ? lifting : 0;
      mat.uniforms.light.value = mix(0.08, 0.94, smooth(0.35, 1, open)) * (1 - lifted * 0.3);
      mat.uniforms.gloss.value = (p - 0.5) * 0.3;
      cards.forEach((c) => {
        const on = c.si === seg ? lifting : 0;
        const l = smooth(0, 1, clamp((on - (c.i / Math.max(1, c.n)) * 0.22) / 0.78));
        const away = c.i - (c.n - 1) / 2;
        c.g.visible = l > 0.002;
        c.g.position.set(c.x + away * 0.16 * l, c.y + (0.1 + Math.sin(time * 0.35 + c.i) * 0.01) * l, 0.05 + l * (0.5 + (c.i % 2) * 0.2));
        c.g.rotation.y = -away * 0.07 * l;
        c.m.uniforms.light.value = 0.9 + l * 0.04;
        (c.sh.material as THREE.MeshBasicMaterial).opacity = l * 0.9;
        c.sh.position.set(0.06 * l, -0.12 * l, 0.048 - c.g.position.z); // the shadow stays on the glass
      });
      const inn = smooth(0, 1, enter);
      root.rotation.y = dir * (-0.2 + p * 0.24) + Math.sin(time * 0.18) * 0.006;
      root.rotation.x = mix(0.3, 0.09, inn) - p * 0.02;
      root.position.y = -1.75 - (1 - inn) * 1.1 + Math.sin(time * 0.28) * 0.01;
      A.set(time, smooth(0.3, 1, enter), p, turn(value), dir);
    },
  };
}

/* ------------------------------------------------------------------ */
/* stage                                                               */
/* ------------------------------------------------------------------ */

export function createRig(canvas: HTMLCanvasElement, opts: RigOptions): Rig {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setClearColor(0x000000, 0);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(gl);
  const envRT = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.62;
  pm.dispose();
  const key = new THREE.DirectionalLight('#f2e2cb', 1.35);
  key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight('#d7bb98', 0.6);
  rim.position.set(6, 2, -5);
  scene.add(key, rim, new THREE.AmbientLight('#7a6352', 0.5));
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  let p = 0, enter = 0, rtl = opts.rtl, vis = false, raf = 0, dead = false, W = 0, H = 0;
  // the first screen is enough to show the device; the others are in place long before their turn
  const tex = opts.screens.map((u, i) => loadTex(u, gl, () => {
    if (i === 0) opts.onReady?.();
    paint();
  }));
  const model = opts.kind === 'sada' ? buildSada(tex) : buildGrow(tex);
  const holder = new THREE.Group();
  holder.add(model.root);
  scene.add(holder);

  const layout = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    W = b.width;
    H = b.height;
    const mobile = window.innerWidth < 900;
    gl.setPixelRatio(Math.min(mobile ? 1.75 : 2, window.devicePixelRatio || 1));
    gl.setSize(W, H, false);
    camera.aspect = W / H;
    // the device gets the whole canvas on phones, and the far ~58% of it beside the copy on wide screens
    const share = mobile ? 1 : 0.58;
    const needW = (mobile ? model.narrow : model.width) / share, needH = model.height * (mobile ? 0.9 : 1);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect));
    camera.position.set(0, 0, dist + 0.6);
    camera.updateProjectionMatrix();
    const viewW = 2 * tan * (dist + 0.6) * camera.aspect;
    holder.position.y = mobile ? 0 : -model.lower; // clear of the header
    holder.position.x = mobile ? 0 : (rtl ? -1 : 1) * viewW * 0.2;
  };
  const t0 = performance.now();
  const paint = () => {
    if (dead || !W) return;
    const time = opts.reduced ? 0 : (performance.now() - t0) / 1000;
    model.render(p, enter, time, { mobile: window.innerWidth < 900, rtl });
    gl.render(scene, camera);
  };
  const loop = () => {
    raf = 0;
    if (dead || !vis) return;
    paint();
    if (!opts.reduced) raf = requestAnimationFrame(loop);
  };
  const ro = new ResizeObserver(() => {
    layout();
    paint();
  });
  ro.observe(canvas);
  layout();
  return {
    set: (v, e) => {
      p = v;
      enter = e;
      if (opts.reduced) paint();
    },
    layout: (r) => {
      rtl = r;
      layout();
      paint();
    },
    visible: (v) => {
      vis = v;
      if (v && !raf) raf = requestAnimationFrame(loop);
    },
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose());
      });
      tex.forEach((x) => x.dispose());
      envRT.dispose();
      gl.dispose();
      if (import.meta.env.PROD) gl.forceContextLoss(); // free the GPU context when the page is rebuilt in the other language
    },
  };
}
