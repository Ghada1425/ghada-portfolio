import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

// GitHub Pages serves the site from /ghada-portfolio/. For a custom domain (or any root host),
// build with BASE_PATH=/  — e.g. set it in the deploy workflow's env.
const base = process.env.BASE_PATH ?? '/ghada-portfolio/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? base : '/',
  plugins: [react()],
  server: { port: 5173 },
  // pre-bundle the three.js line helpers up front so dev never re-optimises mid-session
  optimizeDeps: {
    include: ['three', '@react-three/fiber', 'gsap', 'gsap/ScrollTrigger', 'three/examples/jsm/lines/LineSegments2.js', 'three/examples/jsm/lines/LineSegmentsGeometry.js', 'three/examples/jsm/lines/LineMaterial.js', 'three/examples/jsm/environments/RoomEnvironment.js'],
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: { manualChunks: { three: ['three', '@react-three/fiber'], gsap: ['gsap'] } },
    },
  },
}));
