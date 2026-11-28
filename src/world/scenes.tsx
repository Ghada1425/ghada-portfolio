import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world, L, deriveFrom } from './store';
import { sampleCamera, sampleSky, smooth, bell, clamp01, LAMP } from './path';
import { Dust } from './particles';
import * as LF from './lineforms';
import { LineMorph, useSegments } from './lines';

const C = {
  beige: '#EAE0D4', sand: '#C9B5A3', mocha: '#291E1B', brown: '#8C6E5C',
  gold: '#EBC79B', olive: '#657554', burgundy: '#6B3344',
};

/** Hold on each formation, travel between them. */
export function held(p: number, stages: number) {
  const r = clamp01((p - 0.04) / 0.92) * (stages - 1);
  const a = Math.min(stages - 1, Math.floor(r));
  const f = r - a;
  return a + smooth(0.3, 0.8, f);
}

/* ------------------------------------------------------------------ */
/* Camera + atmosphere                                                 */
/* ------------------------------------------------------------------ */

export function CameraRig() {
  const { camera, size } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const par = useMemo(() => new THREE.Vector3(), []);
  const tgt = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const k = world.reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 6);
    world.smooth += (world.scroll - world.smooth) * k;
    if (Math.abs(world.scroll - world.smooth) < 0.05) world.smooth = world.scroll;
    deriveFrom(world.smooth);
    // in the final chapter the camera's approach to the lamp follows the lamp scene itself
    sampleCamera(world.t >= 12 ? 12 + world.lampP : world.t, pos, look);
    if (!world.reduced && !world.mobile) {
      tgt.set(world.pointer.x * 0.12, -world.pointer.y * 0.07, 0);
      par.lerp(tgt, 0.03);
      pos.add(par);
    }
    camera.position.copy(pos);
    camera.lookAt(look);
    const persp = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const fov = aspect < 0.8 ? 64 : aspect < 1.2 ? 54 : 45;
    if (persp.fov !== fov) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
  });
  return null;
}

export function Atmosphere() {
  const { scene } = useThree();
  const col = useMemo(() => new THREE.Color(C.beige), []);
  const last = useRef({ ink: -1, lamp: -1, sky: '' });
  useMemo(() => {
    scene.background = col;
    scene.fog = new THREE.Fog(col, 10, 40);
  }, [scene, col]);
  const bankSky = useMemo(() => new THREE.Color('#211917'), []);
  useFrame(() => {
    sampleSky(world.t, col);
    if (world.bank > 0) col.lerp(bankSky, world.bank);
    (scene.fog as THREE.Fog).color.copy(col);
    // ink follows the sky so text always contrasts the atmosphere behind it
    const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
    const dark = 1 - smooth(0.16, 0.32, lum);
    const root = document.documentElement.style;
    if (Math.abs(dark - last.current.ink) > 0.004) {
      last.current.ink = dark;
      root.setProperty('--dark', dark.toFixed(3));
    }
    const hex = col.getHexString();
    if (hex !== last.current.sky) {
      last.current.sky = hex;
      root.setProperty('--sky', '#' + hex);
    }
    if (Math.abs(world.lamp - last.current.lamp) > 0.003) {
      last.current.lamp = world.lamp;
      root.setProperty('--lamp', world.lamp.toFixed(3));
    }
  });
  return null;
}

export function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} color={'#fff4e6'} />
      <hemisphereLight args={['#fff1dc', '#3b2c26', 0.35]} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* glow sprite                                                         */
/* ------------------------------------------------------------------ */

let glowTex: THREE.Texture | null = null;
export function getGlow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,240,215,1)');
  grd.addColorStop(0.18, 'rgba(250,222,180,0.7)');
  grd.addColorStop(0.45, 'rgba(235,199,155,0.2)');
  grd.addColorStop(1, 'rgba(235,199,155,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

/* ------------------------------------------------------------------ */
/* The thread: one particle system carries the story                   */
/* idea → wireframe → interface → code → system → park map → app       */
/*      → GROW dimensions → development pathways                       */
/* ------------------------------------------------------------------ */

export function threadStage() {
  const p = L('process');
  const s = L('sada');
  const g = L('grow');
  if (s <= 0 && g <= 0) return held(p, 5);
  return 4 + smooth(0.02, 0.2, s) + smooth(0.4, 0.62, s) + smooth(0.04, 0.26, g) + smooth(0.46, 0.68, g);
}

export function Thread() {
  const K = world.mobile ? 520 : 760;
  const formations = useMemo(
    () => [LF.lineForm(K), LF.wireForm(K), LF.interfaceForm(K), LF.codeForm(K), LF.networkForm(K), LF.parkForm(K), LF.appForm(K), LF.dimensionsForm(K), LF.pathwaysForm(K)],
    [K],
  );
  const group = useRef<THREE.Group>(null!);
  const inner = useRef<THREE.Group>(null!);
  const base = useMemo(() => new THREE.Color('#3d302b'), []);
  const olive = useMemo(() => new THREE.Color('#4f5f3a'), []);
  const side = useRef(0);

  // appears as the process begins, leaves as GROW closes
  const opacity = () => {
    const t = world.t;
    const o = 0.9 * smooth(1.6, 2.04, t) * (1 - smooth(4.86, 5.06, t));
    return world.mobile && t > 2.95 ? o * 0.3 : o;
  };

  useFrame((s, dt) => {
    const t = world.t;
    group.current.visible = t > 1.5 && t < 5.15;
    if (!group.current.visible) return;
    const st = threadStage();
    // centred for the process, beside the reading column for the projects
    const wantSide = world.mobile ? 0 : smooth(2.85, 3.08, t) * (world.dir === 'rtl' ? -2.35 : 2.35);
    side.current += (wantSide - side.current) * (world.reduced ? 1 : 1 - Math.exp(-dt * 4));
    const cam = s.camera.position;
    group.current.position.set(cam.x * 0.4 + side.current, -0.05, cam.z - 9);
    group.current.scale.setScalar(1 - smooth(2.85, 3.08, t) * 0.22);
    // a slow turn reveals depth while the drawing evolves; the camera itself stays calm
    inner.current.rotation.y = world.reduced ? 0 : Math.sin(Math.min(st, 4) * 0.9) * 0.24 * (st < 4.5 ? 1 : 0.2);
    inner.current.rotation.x = world.reduced ? 0 : Math.sin(st * 0.6) * 0.05;
  });
  return (
    <group ref={group}>
      <group ref={inner}>
        <LineMorph
          formations={formations}
          getStage={threadStage}
          getOpacity={opacity}
          color={'#3d302b'}
          width={1.15}
          tint={(c) => c.copy(base).lerp(olive, smooth(6.6, 7.2, threadStage()) * 0.9)}
        />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* AI Pioneers — a quiet constellation of people and ideas             */
/* ------------------------------------------------------------------ */

export function NeuralNet() {
  const { size } = useThree();
  const { nodes, edges } = useMemo(() => LF.neuralLayout(), []);
  const rings = useMemo(() => nodes.flat(), [nodes]);
  const RING = 18;
  const net = useSegments(edges.length + rings.length * RING, '#4a3a33', 1);
  const PULSES = world.mobile ? 26 : 48;
  const pulse = useSegments(PULSES, '#b88a52', 2.2);
  const group = useRef<THREE.Group>(null!);
  const pulseSeeds = useMemo(() => Array.from({ length: PULSES }, () => [Math.random(), Math.floor(Math.random() * edges.length)]), [PULSES, edges.length]);

  useFrame((s) => {
    const t = world.t;
    group.current.visible = t > 6.75 && t < 8.3;
    if (!group.current.visible) return;
    const o = bell(6.85, 7.1, 7.85, 8.15, t);
    const r = L('rawad');
    const cam = s.camera.position;
    const side = world.mobile ? 0 : world.dir === 'rtl' ? -2.4 : 2.4;
    group.current.position.set(cam.x * 0.4 + side, 0, cam.z - 9.5);
    group.current.scale.setScalar(world.mobile ? 0.7 : 0.85);
    if (!world.reduced) group.current.rotation.y = Math.sin(t * 1.3) * 0.25;

    // the network learns: layers connect one after another as the chapter is read
    const grow = smooth(0.0, 0.55, r);
    const a = net.arr;
    let o6 = 0;
    edges.forEach(([p, q, l]) => {
      const k = Math.max(0, Math.min(1, grow * 3 - l));
      a[o6] = p[0]; a[o6 + 1] = p[1]; a[o6 + 2] = p[2];
      a[o6 + 3] = p[0] + (q[0] - p[0]) * k; a[o6 + 4] = p[1] + (q[1] - p[1]) * k; a[o6 + 5] = p[2] + (q[2] - p[2]) * k;
      o6 += 6;
    });
    rings.forEach((c) => {
      for (let i = 0; i < RING; i++) {
        const a0 = (i / RING) * Math.PI * 2, a1 = ((i + 1) / RING) * Math.PI * 2, rr = 0.09;
        a[o6] = c[0] + Math.cos(a0) * rr; a[o6 + 1] = c[1] + Math.sin(a0) * rr; a[o6 + 2] = c[2];
        a[o6 + 3] = c[0] + Math.cos(a1) * rr; a[o6 + 4] = c[1] + Math.sin(a1) * rr; a[o6 + 5] = c[2];
        o6 += 6;
      }
    });
    net.commit();
    net.mat.opacity = 0.75 * o * (world.mobile ? 0.2 : 1);
    net.mat.resolution.set(size.width, size.height);

    // signals travel forward through the layers: knowledge passed on
    const time = world.reduced ? 0 : s.clock.elapsedTime;
    const pa = pulse.arr;
    pulseSeeds.forEach(([sd, ei], i) => {
      const [p, q, l] = edges[ei];
      const reach = Math.max(0, Math.min(1, grow * 3 - l));
      const u = ((sd + time * 0.35 + r * 2) % 1) * reach;
      const u2 = Math.max(0, u - 0.12);
      const j = i * 6;
      pa[j] = p[0] + (q[0] - p[0]) * u2; pa[j + 1] = p[1] + (q[1] - p[1]) * u2; pa[j + 2] = p[2] + (q[2] - p[2]) * u2;
      pa[j + 3] = p[0] + (q[0] - p[0]) * u; pa[j + 4] = p[1] + (q[1] - p[1]) * u; pa[j + 5] = p[2] + (q[2] - p[2]) * u;
    });
    pulse.commit();
    pulse.mat.opacity = 0.9 * o * smooth(0.15, 0.3, r) * (world.mobile ? 0.3 : 1);
    pulse.mat.resolution.set(size.width, size.height);
  });
  return (
    <group ref={group}>
      <primitive object={net.obj} />
      <primitive object={pulse.obj} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Principles — particles that quietly change formation                */
/* ------------------------------------------------------------------ */

export function Principles() {
  const K = world.mobile ? 420 : 600;
  const formations = useMemo(() => [LF.orbitForm(K), LF.latticeForm(K), LF.spiralForm(K), LF.cubeForm(K), LF.ripplesForm(K)], [K]);
  const group = useRef<THREE.Group>(null!);
  useFrame((s) => {
    const t = world.t;
    group.current.visible = t > 10.7 && t < 12.2;
    if (!group.current.visible) return;
    const cam = s.camera.position;
    group.current.position.set(cam.x * 0.4, 0.35, cam.z - 10);
    group.current.scale.setScalar(world.mobile ? 0.62 : 0.8);
    if (!world.reduced) {
      group.current.rotation.y = held(L('principles'), 5) * 0.5;
      group.current.rotation.x = 0.22;
    }
  });
  return (
    <group ref={group}>
      <LineMorph
        formations={formations}
        getStage={() => held(L('principles'), 5)}
        getOpacity={() => 0.85 * bell(10.85, 11.1, 11.85, 12.02, world.t)}
        color={'#6e5546'}
        width={1.4}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The final light — controlled by scroll position only                */
/* ------------------------------------------------------------------ */

export function Lamp() {
  const group = useRef<THREE.Group>(null!);
  const swing = useRef<THREE.Group>(null!);
  const bulb = useRef<THREE.MeshStandardMaterial>(null!);
  const inner = useRef<THREE.MeshStandardMaterial>(null!);
  const glow = useRef<THREE.Sprite>(null!);
  const halo = useRef<THREE.Sprite>(null!);
  const light = useRef<THREE.PointLight>(null!);
  const shadeGeom = useMemo(() => {
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      prof.push(new THREE.Vector2(0.07 + Math.pow(u, 2.1) * 0.56, 0.5 - u * 0.5));
    }
    return new THREE.LatheGeometry(prof, 72);
  }, []);
  const cord = useMemo(
    () => new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0, 12, 0)]),
      new THREE.LineBasicMaterial({ color: '#5a463d' }),
    ),
    [],
  );

  useFrame((s) => {
    const t = world.t;
    group.current.visible = t > 11.5 && world.lampP > 0.1;
    if (!group.current.visible) {
      world.lamp = 1;
      return;
    }
    // scroll position is the only switch: bright while reading, dims toward the end, off at the very bottom
    // scroll position is the only switch: arrives lit, holds, dims, and is off at the very end
    const lp = world.lampP;
    const L0 = smooth(0.14, 0.36, lp) * (1 - smooth(0.62, 0.97, lp));
    world.lamp = L0;
    group.current.position.y = LAMP.y + (1 - smooth(0.12, 0.42, lp)) * 3.8;
    const flicker = world.reduced ? 1 : 1 + Math.sin(s.clock.elapsedTime * 11) * 0.004;
    bulb.current.emissiveIntensity = 0.08 + L0 * 2.6 * flicker;
    inner.current.emissiveIntensity = L0 * 0.9;
    light.current.intensity = L0 * 10;
    (glow.current.material as THREE.SpriteMaterial).opacity = L0 * 0.85;
    glow.current.scale.setScalar(1.3 + L0 * 1.3);
    (halo.current.material as THREE.SpriteMaterial).opacity = L0 * 0.22;
    halo.current.scale.setScalar(5 + L0 * 4);
    if (!world.reduced) swing.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.5) * 0.008;
  });

  return (
    <group ref={group} position={LAMP}>
      <group ref={swing}>
        <primitive object={cord} />
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.04, 0.055, 0.1, 16]} />
          <meshStandardMaterial color={'#3a2c27'} roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh geometry={shadeGeom}>
          <meshStandardMaterial color={'#3a2a24'} roughness={0.4} metalness={0.3} side={THREE.FrontSide} />
        </mesh>
        <mesh geometry={shadeGeom} scale={[0.985, 1, 0.985]}>
          <meshStandardMaterial ref={inner} color={'#2a1f1b'} emissive={C.gold} emissiveIntensity={1} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.11, 24, 24]} />
          <meshStandardMaterial ref={bulb} color={'#fff2dc'} emissive={'#ffd9a3'} emissiveIntensity={2.6} />
        </mesh>
        <sprite ref={glow} position={[0, -0.02, 0.05]}>
          <spriteMaterial map={getGlow()} transparent depthWrite={false} blending={THREE.AdditiveBlending} color={'#ffcf8f'} fog={false} />
        </sprite>
        <sprite ref={halo} position={[0, -1.4, 0]}>
          <spriteMaterial map={getGlow()} transparent depthWrite={false} blending={THREE.AdditiveBlending} color={'#ebc79b'} fog={false} />
        </sprite>
        <pointLight ref={light} position={[0, -0.1, 0]} color={'#ffd29a'} distance={10} decay={1.6} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* atmosphere dust — sparse, only where it adds depth                  */
/* ------------------------------------------------------------------ */

export function AmbientDust() {
  return (
    <>
      {/* opening: a few warm motes in the dark */}
      <Dust count={world.mobile ? 70 : 140} center={new THREE.Vector3(0, 0, -6)} spread={[14, 8, 14]} color={C.gold} size={2.2} additive
        getOpacity={() => 0.5 * (1 - smooth(0.45, 0.65, world.t))} />
      {/* final light */}
      <Dust count={world.mobile ? 60 : 120} center={new THREE.Vector3(0, 1.2, LAMP.z + 1)} spread={[10, 7, 8]} color={C.gold} size={2} additive
        getOpacity={() => (world.t > 11.9 ? 0.5 * world.lamp : 0)} />
    </>
  );
}
