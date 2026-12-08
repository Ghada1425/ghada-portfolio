import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraRig, Atmosphere, Lights, Lamp, AmbientDust } from './scenes';
import { world } from './store';

/** Paint the world each frame — except while the opening covers it completely. Everything else keeps running. */
function Paint() {
  useFrame(({ gl, scene, camera }) => {
    if (!world.covered) gl.render(scene, camera);
  }, 1);
  return null;
}

/** One fixed canvas behind the whole page — a single world the camera flies through. */
export default function Experience() {
  return (
    <div className="world" aria-hidden="true">
      <Canvas
        dpr={[1, world.mobile ? 1.4 : 1.75]}
        gl={{ antialias: !world.mobile, powerPreference: 'high-performance', alpha: false }}
        camera={{ fov: 45, near: 0.05, far: 60, position: [0, 0, 8] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping;
          gl.toneMappingExposure = 1.0;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <CameraRig />
        <Atmosphere />
        <Lights />
        <AmbientDust />
        <Lamp />
        <Paint />
      </Canvas>
    </div>
  );
}
