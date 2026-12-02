import * as THREE from 'three';

/**
 * A calm, continuous camera: a slow dolly forward through one world, keyed on chapter time `t`
 * (section index + progress until the next section reaches the top). Big moves are reserved for
 * the two meaningful moments — entering the story and approaching the final lamp.
 */

/** world distance travelled per chapter */
export const STEP = 12;
export const LAMP_T = 12.85;
export const LAMP = new THREE.Vector3(0, 1.75, -(LAMP_T * STEP) - 7.2);
export const CONSTELLATION_T = 7.45;

export function sampleCamera(t: number, pos: THREE.Vector3, look: THREE.Vector3) {
  // the final chapter eases the camera into a quiet resting place beneath the lamp
  const tt = t > 12 ? 12 + smooth(12, 13, t) * (LAMP_T - 12) : t;
  const z = -tt * STEP;
  const sway = Math.sin(tt * 0.45) * 0.18;
  pos.set(sway, Math.sin(tt * 0.6) * 0.06, z);
  look.set(sway * 0.4, 0, z - 10);
}

/** Atmosphere script. Dark warm mocha at both ends; light, airy interiors. */
export const SKY: { t: number; c: string }[] = [
  { t: 0, c: '#241c18' }, // rich espresso, the one colour that holds the whole site together
  { t: 2.75, c: '#241c18' },
  { t: 3.05, c: '#1e1815' }, // SADA and GROW: one step deeper, so their screens can be lit softly
  { t: 4.85, c: '#1e1815' },
  { t: 5.1, c: '#241c18' },
  { t: 11.9, c: '#241c18' },
  { t: 12.3, c: '#1e1815' },
  { t: 12.72, c: '#15100d' },
  { t: 13, c: '#0d0a08' }, // the lamp goes out
];

const skyCols = SKY.map((s) => new THREE.Color(s.c));
export function sampleSky(t: number, out: THREE.Color) {
  const n = SKY.length;
  if (t <= SKY[0].t) return out.copy(skyCols[0]);
  if (t >= SKY[n - 1].t) return out.copy(skyCols[n - 1]);
  for (let i = 0; i < n - 1; i++) {
    if (t >= SKY[i].t && t <= SKY[i + 1].t) {
      const f = (t - SKY[i].t) / (SKY[i + 1].t - SKY[i].t);
      const e = f * f * (3 - 2 * f);
      return out.copy(skyCols[i]).lerp(skyCols[i + 1], e);
    }
  }
  return out;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** 0→1→0 window */
export const bell = (a: number, b: number, c: number, d: number, v: number) => smooth(a, b, v) * (1 - smooth(c, d, v));
