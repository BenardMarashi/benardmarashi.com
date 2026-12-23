// The three structural bays. One small renderer draws all three, and only the ones on screen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { reduced, small } from '../stage3d.js';
import { dress, skyEnvironment, groundShadow, unpack } from './model.js';

export async function frames(tiles) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const env = skyEnvironment(renderer), cam = new THREE.PerspectiveCamera(17, 1, 20, 90);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(await unpack('/work/models/construction-frames.gz.glb'));
  const dpr = Math.min(small ? devicePixelRatio : devicePixelRatio * 1.4, 2);
  const list = tiles.map((canvas) => {
    const name = canvas.dataset.frame, node = gltf.scene.getObjectByName(name), S = { value: reduced ? 5 : 0 }, scene = new THREE.Scene();
    (node.isMesh ? [node] : node.children).forEach((m) => dress(m, { S })); scene.environment = env; scene.environmentIntensity = .62; scene.add(node);
    const sh = groundShadow(11.2, 11.2, .3); sh.position.y = -.52; scene.add(sh);
    const sun = new THREE.DirectionalLight(0xfff0dc, 3); sun.position.set(-7, 17, 13); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3; sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 4, far: 42 }); scene.add(sun);
    const it = { canvas, ctx: canvas.getContext('2d'), scene, S, node, on: false, seen: false, spin: 0, want: 0, drag: null, dirty: true };
    new IntersectionObserver(([e]) => { it.on = e.isIntersecting; it.dirty = true; if (e.intersectionRatio > .4) it.seen = true; wake(); }, { threshold: [0, .45] }).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => { it.drag = { x: e.clientX, w: it.want }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (it.drag) { it.want = it.drag.w + (e.clientX - it.drag.x) * .009; wake(); } });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { it.drag = null; });
    return it;
  });
  let raf = 0, prev = 0;
  function wake() { if (!raf) { prev = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0; const dt = prev ? Math.min((now - prev) / 1000, .05) : 1 / 60; prev = now; let more = false;
    for (const it of list) {
      if (!it.on) continue;
      let move = it.dirty; it.dirty = false;
      if (it.seen && it.S.value < 5 && !reduced) { it.S.value = Math.min(5, it.S.value + dt * 2.1); move = more = true; }
      const d = it.want - it.spin; if (Math.abs(d) > .0005) { it.spin += d * (reduced ? 1 : 1 - Math.exp(-dt * 9)); move = more = true; }
      if (move) draw(it);
    }
    if (more) raf = requestAnimationFrame(tick);
  }
  function draw(it) {
    const w = it.canvas.clientWidth, h = it.canvas.clientHeight; if (!w) return;
    const W = Math.round(w * dpr), Hh = Math.round(h * dpr); if (it.canvas.width !== W || it.canvas.height !== Hh) { it.canvas.width = W; it.canvas.height = Hh; }
    renderer.setPixelRatio(1); renderer.setSize(W, Hh, false); cam.aspect = w / h;
    const az = Math.PI / 4, el = .5, span = Math.max(12.6 * 1.44 * h / w, 14.6), dist = span / 2 / Math.tan(cam.fov * Math.PI / 360);
    cam.position.set(Math.sin(az) * Math.cos(el) * dist, 1.9 + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, 1.9, 0); cam.updateProjectionMatrix();
    it.node.rotation.y = it.spin; renderer.render(it.scene, cam); it.ctx.clearRect(0, 0, W, Hh); it.ctx.drawImage(renderer.domElement, 0, 0);
  }
  addEventListener('resize', () => { list.forEach((i) => { i.dirty = true; }); wake(); });
  await Promise.all(list.map((i) => renderer.compileAsync(i.scene, cam)));
  wake();
}
