import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from './store';

/** Soft round points — one tiny shader shared by every particle system in the film. */
export function makePointsMaterial(color: string, size = 6, opacity = 1, additive = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uSize: { value: size },
      uOpacity: { value: opacity },
      uPixel: { value: Math.min(window.devicePixelRatio, 1.75) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uSize; uniform float uPixel; uniform float uTime;
      varying float vSeed; varying float vDepth;
      void main(){
        vSeed = aSeed;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
        float tw = 0.75 + 0.25 * sin(uTime * 1.3 + aSeed * 40.0);
        gl_PointSize = uSize * uPixel * (0.55 + aSeed * 0.9) * tw * (8.0 / max(vDepth, 0.5));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vSeed; varying float vDepth;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        float fog = smoothstep(46.0, 8.0, vDepth);
        gl_FragColor = vec4(uColor, a * uOpacity * fog);
        if (gl_FragColor.a < 0.004) discard;
      }`,
  });
}

/**
 * Particles that morph between formations.
 * `getStage()` returns a float: 2.4 means 40% of the way from formation 2 to 3.
 */
export function MorphParticles({
  formations,
  getStage,
  getOpacity,
  color,
  size = 5,
  additive = false,
  spin = 0,
  tint,
}: {
  formations: Float32Array[];
  getStage: () => number;
  getOpacity: () => number;
  color: string;
  size?: number;
  additive?: boolean;
  spin?: number;
  /** optional per-frame colour update */
  tint?: (c: THREE.Color) => void;
}) {
  const count = formations[0].length / 3;
  const ref = useRef<THREE.Points>(null!);
  const { geom, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(formations[0].slice(), 3));
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) seeds[i] = Math.random();
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    return { geom: g, mat: makePointsMaterial(color, size, 1, additive) };
  }, [formations, color, size, additive, count]);

  useFrame((state) => {
    const o = getOpacity();
    ref.current.visible = o > 0.003;
    if (!ref.current.visible) return;
    mat.uniforms.uOpacity.value = o;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (tint) tint(mat.uniforms.uColor.value);
    const s = Math.max(0, Math.min(formations.length - 1, getStage()));
    const a = Math.floor(s);
    const b = Math.min(formations.length - 1, a + 1);
    const f = s - a;
    const A = formations[a], B = formations[b];
    const pos = geom.attributes.position.array as Float32Array;
    const seeds = geom.attributes.aSeed.array as Float32Array;
    const time = state.clock.elapsedTime;
    const still = world.reduced ? 0 : 1;
    for (let i = 0; i < count; i++) {
      // stagger: each particle leaves a little earlier/later → organic flow instead of a linear tween
      const sd = seeds[i];
      let k = (f - sd * 0.35) / 0.65;
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      k = k * k * (3 - 2 * k);
      const j = i * 3;
      const arc = Math.sin(k * Math.PI) * 0.22 * (sd - 0.5); // slight curved travel
      const drift = still * 0.012 * Math.sin(time * 0.5 + sd * 30);
      pos[j] = A[j] + (B[j] - A[j]) * k + arc + drift;
      pos[j + 1] = A[j + 1] + (B[j + 1] - A[j + 1]) * k + drift;
      pos[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * k - arc;
    }
    geom.attributes.position.needsUpdate = true;
    if (spin) ref.current.rotation.y = spin * s;
  });

  return <points ref={ref} geometry={geom} material={mat} frustumCulled={false} />;
}

/** Ambient floating dust used as atmosphere between chapters. */
export function Dust({
  count,
  center,
  spread,
  color,
  size = 3,
  getOpacity,
  additive = false,
}: {
  count: number;
  center: THREE.Vector3;
  spread: [number, number, number];
  color: string;
  size?: number;
  getOpacity: () => number;
  additive?: boolean;
}) {
  const ref = useRef<THREE.Points>(null!);
  const { geom, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * spread[0];
      p[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
      p[i * 3 + 2] = (Math.random() - 0.5) * spread[2];
      s[i] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
    return { geom: g, mat: makePointsMaterial(color, size, 1, additive) };
  }, [count, spread, color, size, additive]);
  useFrame((state) => {
    const o = getOpacity();
    ref.current.visible = o > 0.003;
    if (!ref.current.visible) return;
    mat.uniforms.uOpacity.value = o;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (!world.reduced) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.05) * 0.15;
  });
  return <points ref={ref} geometry={geom} material={mat} position={center} />;
}
