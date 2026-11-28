import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { world } from './store';

/** A fine, pixel-width line material (same look on every screen density). */
export function makeLineMaterial(color: string, width = 1.2, opacity = 1, additive = false) {
  const m = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: width, transparent: true, opacity, depthWrite: false });
  if (additive) m.blending = THREE.AdditiveBlending;
  return m;
}

/**
 * Fine lines that re-draw themselves from one formation into the next.
 * `getStage()` → 2.4 means 40% of the way from formation 2 to 3.
 */
export function LineMorph({
  formations, getStage, getOpacity, color, width = 1.15, tint,
}: {
  formations: Float32Array[];
  getStage: () => number;
  getOpacity: () => number;
  color: string;
  width?: number;
  tint?: (c: THREE.Color) => void;
}) {
  const { size } = useThree();
  const K = formations[0].length / 6;
  const { obj, mat, arr, seeds } = useMemo(() => {
    const arr = formations[0].slice();
    const geom = new LineSegmentsGeometry();
    geom.setPositions(arr);
    const mat = makeLineMaterial(color, width);
    const obj = new LineSegments2(geom, mat);
    obj.frustumCulled = false;
    const seeds = new Float32Array(K).map((_, i) => ((i * 0.6180339) % 1) * 0.6 + Math.random() * 0.4);
    return { obj, mat, arr, seeds };
  }, [formations, color, width, K]);
  const last = useRef(-1);

  useFrame(() => {
    const o = getOpacity();
    obj.visible = o > 0.003;
    if (!obj.visible) return;
    mat.opacity = o;
    mat.resolution.set(size.width, size.height);
    if (tint) tint(mat.color);
    const s = Math.max(0, Math.min(formations.length - 1, getStage()));
    if (Math.abs(s - last.current) < 1e-5) return; // nothing moved — the drawing rests
    last.current = s;
    const a = Math.floor(s);
    const b = Math.min(formations.length - 1, a + 1);
    const f = s - a;
    const A = formations[a], B = formations[b];
    for (let i = 0; i < K; i++) {
      // each stroke departs a little earlier/later → the drawing re-forms like ink, not like a tween
      let k = (f - seeds[i] * 0.4) / 0.6;
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      k = k * k * (3 - 2 * k);
      const j = i * 6;
      const lift = Math.sin(k * Math.PI) * 0.18 * (seeds[i] - 0.5);
      for (let c = 0; c < 6; c++) arr[j + c] = A[j + c] + (B[j + c] - A[j + c]) * k + (c % 3 === 2 ? lift : 0);
    }
    const attr = obj.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
    attr.data.needsUpdate = true;
  });

  return <primitive object={obj} />;
}

/** Static or animated plain segments (used by the neural network). */
export function useSegments(count: number, color: string, width: number, additive = false) {
  return useMemo(() => {
    const arr = new Float32Array(count * 6);
    const geom = new LineSegmentsGeometry();
    geom.setPositions(arr);
    const mat = makeLineMaterial(color, width, 1, additive);
    const obj = new LineSegments2(geom, mat);
    obj.frustumCulled = false;
    const commit = () => {
      (obj.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
    };
    return { obj, mat, arr, commit };
  }, [count, color, width, additive]);
}

export { world };
