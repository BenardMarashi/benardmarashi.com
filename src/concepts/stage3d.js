// Shared 3D stage for the concept pages: crisp, lit, and idle whenever nothing moves or it is off screen.
//
//   const s = await createStage(canvas, { fov: 28, exposure: 1 });
//   const gltf = await s.load('/work/models/dental.glb');   s.scene.add(gltf.scene);
//   s.onFrame((dt, t) => { ...; return true; });  // return true while something is moving
//   s.start();                                     // compiles, uploads, then draws
//   s.invalidate();                                // ask for one more frame (scroll, pointer)
import {
  ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = matchMedia('(max-width: 760px)').matches;

export async function createStage(canvas, { fov = 28, near = 0.1, far = 200, exposure = 1, environment = 0.6, shadows = true, toneMapping = ACESFilmicToneMapping } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, near, far);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = environment;
  pmrem.dispose();

  const top = Math.min(small ? devicePixelRatio : devicePixelRatio * 1.5, 2);
  const floor = Math.min(top, 1);
  let dpr = top, ceiling = top;
  const frames = [], resizers = [];
  let running = false, visible = true, dirty = true, raf = 0, prev = 0, time = 0, n = 0, sum = 0, slow = 0, fast = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    for (const f of resizers) f(w, h);
    camera.updateProjectionMatrix();
    dirty = true;
    wake();
  }
  function tick(now) {
    raf = 0;
    if (!running || !visible || document.hidden) { prev = 0; return; }
    const gap = prev ? (now - prev) / 1000 : 1 / 60;
    prev = now;
    const dt = Math.min(gap, 0.05);
    time += dt;
    let moving = false;
    for (const f of frames) moving = f(dt, time) || moving;
    if (moving || dirty) { dirty = false; renderer.render(scene, camera); }
    // Step the resolution down if the device cannot keep up; never back to a level that failed.
    if (gap > 0.5) n = sum = slow = 0;
    else if (moving) {
      n++; sum += gap;
      if (sum >= 1) {
        const avg = sum / n; n = sum = 0;
        slow = avg > 1 / 45 ? slow + 1 : 0; fast = avg < 1 / 57 ? fast + 1 : 0;
        if (slow >= 2 && dpr > floor) { const was = dpr; dpr = Math.max(floor, dpr - 0.25); ceiling = (dpr + was) / 2; slow = 0; resize(); }
        else if (fast >= 5 && dpr < ceiling) { dpr = Math.min(ceiling, dpr + 0.25); fast = 0; resize(); }
      }
    }
    if (moving) wake(); else prev = 0;
  }
  function wake() { if (running && !raf && visible && !document.hidden) raf = requestAnimationFrame(tick); }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; wake(); }, { rootMargin: '10%' }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  return {
    renderer, scene, camera,
    load: (url) => loader.loadAsync(url).then((g) => {
      const max = renderer.capabilities.getMaxAnisotropy();
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = shadows;
        for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = max;
      });
      return g;
    }),
    onFrame: (f) => frames.push(f),
    onResize: (f) => { resizers.push(f); },
    invalidate: () => { dirty = true; wake(); },
    async start() {
      resize();
      await renderer.compileAsync(scene, camera);
      running = true; dirty = true; wake();
      canvas.dataset.ready = '';
    },
  };
}
