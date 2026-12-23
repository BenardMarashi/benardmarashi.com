// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://benardmarashi.com',
  build: { inlineStylesheets: 'always' },
  // Known up front, so the dev server never reloads a page to add one of these.
  vite: { optimizeDeps: { include: ['three', 'three/examples/jsm/environments/RoomEnvironment.js', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'gsap', 'gsap/ScrollTrigger', 'gsap/SplitText'] } },
});
