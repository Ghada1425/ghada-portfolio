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
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** scroll → { seg, local, value }: each screen holds for most of its share, then turns into the next */
export const HOLD = 0.68;
export function stepAt(p: number, n: number) {
  const u = clamp(p) * n;
  const seg = Math.min(n - 1, Math.floor(u));
  const local = Math.min(1, u - seg);
  return { seg, local, value: Math.min(n - 1, seg + (seg < n - 1 ? smooth(HOLD, 1, local) : 0)) };
}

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
      warm: { value: new THREE.Color(0.95, 0.885, 0.8) },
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
          float y=uv.y-k;
          vec3 body = y>=0.0 ? texture2D(a,vec2(uv.x,y)).rgb : texture2D(b,vec2(uv.x,y+1.0)).rgb;
          vec3 bar = mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,k);
          c = uv.y>1.0-nav ? bar : body;
        }
        // warm, lowered light with a gentle fall-off: the interface keeps its own colours, only dimmer
        float fall=1.0-0.2*smoothstep(0.15,0.95,length((vUv-vec2(0.42,0.66))*vec2(0.9,1.0)));
        c*=warm*light*fall;
        float band=smoothstep(0.0,0.35,vUv.x+vUv.y*0.45-0.62+gloss)*(1.0-smoothstep(0.35,0.52,vUv.x+vUv.y*0.45-0.62+gloss));
        c+=vec3(1.0,0.94,0.84)*band*0.028;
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
/* the air around a device                                             */
/* ------------------------------------------------------------------ */

type Air = { group: THREE.Group; set: (time: number, presence: number, drift: number) => void };

/**
 * Quiet depth behind the product: a few translucent organic forms — lit only along their edges, slowly
 * breathing — and fine motes drifting at different distances. Never in front of a screen.
 */
function air(forms: { at: [number, number, number]; size: [number, number, number]; tint: string; seed: number; strength: number }[], box: [number, number, number], count: number): Air {
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 40);
  const mats = forms.map((f) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { t: { value: 0 }, seed: { value: f.seed }, tint: { value: new THREE.Color(f.tint) }, a: { value: 0 } },
      vertexShader: `uniform float t; uniform float seed; varying vec3 vN; varying vec3 vV;
        float w(vec3 p){ return sin(p.x*1.9+t*0.21+seed)*0.17+sin(p.y*2.3-t*0.17+seed*1.7)*0.15+sin((p.z+p.x)*2.7+t*0.13+seed*0.6)*0.1; }
        void main(){
          vec3 n=normalize(position); float d=w(n);
          vec3 tx=normalize(cross(n,vec3(0.0,1.0,0.01))), ty=cross(n,tx); float e=0.02;
          vec3 p0=n*(1.0+d), p1=normalize(n+tx*e), p2=normalize(n+ty*e); p1*=1.0+w(p1); p2*=1.0+w(p2);
          vN=normalize(normalMatrix*normalize(cross(p1-p0,p2-p0)));
          vec4 mv=modelViewMatrix*vec4(p0,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 tint; uniform float a; varying vec3 vN; varying vec3 vV;
        void main(){ float f=1.0-abs(dot(normalize(vN),normalize(vV))); float l=0.6+0.4*normalize(vN).y;
          gl_FragColor=vec4(tint,(pow(f,2.6)*0.5+0.035)*l*a);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...f.at);
    mesh.scale.set(...f.size);
    mesh.renderOrder = -3;
    group.add(mesh);
    return { m, mesh, f };
  });
  // motes
  let seed = 91;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pos = new Float32Array(count * 3), ph = new Float32Array(count), sz = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() * 2 - 1) * box[0];
    pos[i * 3 + 1] = (r() * 2 - 1) * box[1];
    pos[i * 3 + 2] = -0.9 - r() * box[2];
    ph[i] = r() * 6.283;
    sz[i] = 0.5 + r() * r() * 1.8;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  pg.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { t: { value: 0 }, a: { value: 0 }, k: { value: 1 } },
    vertexShader: `uniform float t; uniform float k; attribute float ph; attribute float sz; varying float vA;
      void main(){ vec3 p=position; p.y+=sin(t*0.16+ph)*0.22; p.x+=cos(t*0.12+ph*1.6)*0.2;
        vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=sz*k/-mv.z; vA=0.5+0.5*sin(t*0.45+ph*2.0); }`,
    fragmentShader: `uniform float a; varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float m=smoothstep(0.5,0.08,d);
      gl_FragColor=vec4(0.72,0.55,0.36,m*a*(0.28+0.5*vA));
      #include <colorspace_fragment>
    }`,
  });
  const pts = new THREE.Points(pg, pm);
  pts.frustumCulled = false;
  pts.renderOrder = -2;
  group.add(pts);
  return {
    group,
    set: (time, presence, drift) => {
      mats.forEach(({ m, mesh, f }, i) => {
        m.uniforms.t.value = time;
        m.uniforms.a.value = presence * f.strength;
        mesh.rotation.set(time * 0.02 + drift * 0.7 + i, drift * 1.1 + time * 0.015 * (i % 2 ? -1 : 1), drift * 0.4 + f.seed);
        mesh.position.y = f.at[1] + (0.5 - drift) * (0.5 + i * 0.25);
      });
      pm.uniforms.t.value = time;
      pm.uniforms.a.value = presence;
      pm.uniforms.k.value = window.innerHeight * 0.052 * Math.min(2, window.devicePixelRatio || 1);
      pts.position.y = (drift - 0.5) * 0.9;
      pts.rotation.y = (drift - 0.5) * 0.16;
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
  const metal = new THREE.MeshStandardMaterial({ color: '#8a745f', metalness: 1, roughness: 0.27, envMapIntensity: 0.85 });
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
  const A = air([
    { at: [-0.9, 1.0, -4.8], size: [2.1, 2.7, 1.5], tint: '#8d9a6a', seed: 1.3, strength: 0.62 },
    { at: [2.2, -0.9, -5.2], size: [2.7, 2.3, 1.6], tint: '#b79a74', seed: 4.1, strength: 0.6 },
    { at: [0.5, 2.1, -6.6], size: [3.3, 2.1, 1.6], tint: '#7d6a55', seed: 7.7, strength: 0.5 },
  ], [4.6, 3.5, 4.6], 230);
  root.add(A.group);

  /** where a phone stands when it is d places from focus */
  const slot = (d: number, spread: number) => {
    const ad = Math.abs(d), sg = Math.sign(d);
    const near = smooth(0, 1, ad), far = smooth(1, 2, ad);
    return {
      x: sg * mix(mix(0, 1.95, near), 0.95, far) * spread,
      y: mix(mix(0, 0.16, near), 0.1, far),
      z: mix(mix(0.5, -1.7, near), -3.2, far),
      ry: mix(-0.2, -sg * 0.5, near) * (ad > 1 ? 1 - far * 0.5 : 1),
      light: mix(mix(0.74, 0.24, near), 0.12, far),
      a: 1 - far * 0.6,
    };
  };
  return {
    root,
    width: 5.6, height: 6.1, narrow: 3.7,
    render: (p: number, enter: number, time: number, o: { mobile: boolean; rtl: boolean }) => {
      const n = phones.length;
      const { value, local } = stepAt(p, n);
      const inn = smooth(0.05, 1, enter);
      const dir = o.rtl ? -1 : 1;
      phones.forEach((ph, i) => {
        const s = slot(i - value, o.mobile ? 0.62 : 1);
        ph.g.position.set(s.x * dir, s.y - (1 - inn) * (1.5 + i * 0.8) + Math.sin(time * 0.5 + i * 1.7) * 0.022, s.z);
        ph.g.rotation.set(0.045 + Math.sin(time * 0.37 + i) * 0.01, s.ry * dir + (local - 0.35) * 0.14 * dir + (1 - inn) * 0.95 * dir, -0.012 * dir);
        ph.mat.uniforms.light.value = s.light * mix(0.12, 1, smooth(0.35, 1, enter));
        ph.mat.uniforms.gloss.value = (local - 0.4) * 0.5;
      });
      A.set(time, smooth(0.2, 0.95, enter), p);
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

  const A = air([
    { at: [-2.3, 2.5, -5.4], size: [2.7, 2.2, 1.5], tint: '#8d9a6a', seed: 2.2, strength: 0.46 },
    { at: [2.5, 1.5, -6], size: [2.9, 2.5, 1.6], tint: '#b79a74', seed: 5.6, strength: 0.5 },
  ], [5, 3.4, 4.4], 190);
  A.group.position.y = 1.6;
  root.add(A.group);

  return {
    root,
    width: 6.6, height: 5.3, narrow: 6.25,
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
      const lifting = smooth(0.1, 0.34, local) * (seg < n - 1 ? 1 - smooth(0.5, HOLD, local) : 1);
      const lifted = LIFTS[seg].length ? lifting : 0;
      mat.uniforms.light.value = mix(0.08, 0.9, smooth(0.35, 1, open)) * (1 - lifted * 0.34);
      mat.uniforms.gloss.value = Math.sin(time * 0.16) * 0.06 + (p - 0.5) * 0.4;
      cards.forEach((c) => {
        const on = c.si === seg ? lifting : 0;
        const l = smooth(0, 1, clamp((on - (c.i / Math.max(1, c.n)) * 0.22) / 0.78));
        const away = c.i - (c.n - 1) / 2;
        c.g.visible = l > 0.002;
        c.g.position.set(c.x + away * 0.16 * l, c.y + (0.1 + Math.sin(time * 0.6 + c.i) * 0.018) * l, 0.05 + l * (0.5 + (c.i % 2) * 0.2));
        c.g.rotation.y = -away * 0.07 * l;
        c.m.uniforms.light.value = 0.9 + l * 0.04;
        (c.sh.material as THREE.MeshBasicMaterial).opacity = l * 0.9;
        c.sh.position.set(0.06 * l, -0.12 * l, 0.048 - c.g.position.z); // the shadow stays on the glass
      });
      const inn = smooth(0, 1, enter);
      root.rotation.y = dir * (-0.36 + p * 0.44) + Math.sin(time * 0.22) * 0.012;
      root.rotation.x = mix(0.34, 0.13, inn) - p * 0.03;
      root.position.y = -1.75 - (1 - inn) * 1.1 + Math.sin(time * 0.4) * 0.015;
      A.set(time, smooth(0.2, 0.95, enter), p);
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
  scene.environmentIntensity = 0.72;
  pm.dispose();
  const key = new THREE.DirectionalLight('#f2e2cb', 1.35);
  key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight('#d7bb98', 1.5);
  rim.position.set(6, 2, -5);
  scene.add(key, rim, new THREE.AmbientLight('#7a6352', 0.5));
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  let p = 0, enter = 0, rtl = opts.rtl, vis = false, raf = 0, dead = false, W = 0, H = 0;
  let pending = opts.screens.length;
  const tex = opts.screens.map((u) => loadTex(u, gl, () => {
    if (--pending === 0) opts.onReady?.();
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
    const needW = (mobile ? model.narrow : model.width) / share, needH = model.height;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect));
    camera.position.set(0, 0, dist + 0.6);
    camera.updateProjectionMatrix();
    const viewW = 2 * tan * (dist + 0.6) * camera.aspect;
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
