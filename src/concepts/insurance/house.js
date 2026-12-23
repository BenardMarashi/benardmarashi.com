import { DirectionalLight, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PlaneGeometry, ShadowMaterial, Vector3, CanvasTexture, MathUtils } from 'three';
import gsap from 'gsap';
import { createStage, reduced, small } from '../stage3d.js';
import { warm } from './warm.js';
import { applyBaked, lightTexture } from './light.js';
import { createWater } from './water.js';

const V = (x, d, z) => new Vector3(x, z, -d);
const rad = MathUtils.degToRad;
// anchor: the point a callout refers to. view: where the camera goes when it is picked.
export const spots = [
  { at: V(9.9, 1.3, 8.95), view: { to: V(9.6, 2.2, 8.2), az: 38, el: 30, zoom: 1.75 } },
  { at: V(8.85, 1.1, 4.95), view: { to: V(10.2, 1.8, 4.6), az: 14, el: 17, zoom: 2.1 } },
  { at: V(10.5, 4.55, 0.4), view: { to: V(10.6, 3.2, 1.1), az: 8, el: 21, zoom: 2.3 } },
  { at: V(3.0, 1.6, -2.75), view: { to: V(2.4, 1.2, -2.6), az: 20, el: 19, zoom: 1.9 } },
  { at: V(17.2, 1.2, -0.4), view: { to: V(14.8, 3, -0.2), az: 44, el: 26, zoom: 1.5 } },
];
const home = { az: 30, el: 21, zoom: 1 };

export async function createHouse(canvas, { onProject }) {
  const s = await createStage(canvas, { fov: 20, near: 5, far: 200, environment: 0.85, toneMapping: NeutralToneMapping, exposure: 1 });
  const { scene, camera, renderer } = s;
  const [gltf, light, floor, side] = await Promise.all([s.load('/work/models/insurance.glb'), lightTexture('/work/insurance-tex-light.webp'), lightTexture('/work/insurance-tex-floor.webp'), lightTexture('/work/insurance-tex-side.webp')]);
  const rig = new Group(); scene.add(rig); rig.add(gltf.scene);
  let cloud;
  gltf.scene.traverse((o) => {
    if (o.name === 'Cloud') { cloud = o; o.traverse((q) => { q.castShadow = false; }); }
    if (!o.isMesh) return;
    const part = (o.parent && o.parent !== gltf.scene && /^(Cloud|B|F|S|D)$/.test(o.parent.name) ? o.parent.name : o.name)[0];
    o.material = o.material.clone();
    applyBaked(o.material, { B: light, F: floor, S: side }[part]);
    if (o.material.name === 'lamp') { o.material.emissive.set('#FFD98A'); o.material.emissiveIntensity = 0.75; }
    if (o.material.name === 'pane') { o.material.emissive.set('#FFC95C'); o.material.emissiveIntensity = 0.62; }
    if (part === 'C') { o.castShadow = o.receiveShadow = false; }
  });
  const water = createWater({ X1: 23.2, few: small }); rig.add(water.root);

  const sun = new DirectionalLight('#FFF1D6', 2.7);
  sun.position.set(-9, 19, 21); sun.target.position.set(8, 2, -3); scene.add(sun, sun.target); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -14, near: 2, far: 60 }); sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 5;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

  // the block rests on the page colour: a soft contact shadow plus the sun's own
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.filter = 'blur(26px)'; x.fillStyle = 'rgba(60,34,0,.62)'; x.fillRect(70, 70, 372, 116);
  const blob = new Mesh(new PlaneGeometry(27.8 * (512 / 372), 8.3 * (256 / 116)), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(9.3, -5.5, -4.1); rig.add(blob);
  const ground = new Mesh(new PlaneGeometry(90, 60), new ShadowMaterial({ color: '#7A4A00', opacity: 0.22 })); ground.rotation.x = -Math.PI / 2; ground.position.set(9, -5.49, -6); ground.receiveShadow = true; rig.add(ground);

  const cam = { az: home.az, el: home.el, zoom: 1, tx: 9.2, ty: 2.9, tz: -3, lift: 0 }, ptr = { x: 0, y: 0, sx: 0, sy: 0 }, drag = { v: 0, az: 0 };
  let W = 1, H = 1, frame = 1, shift = [0, 0], busy = 0, active = -1, scroll = 0;
  s.onResize((w, h) => {
    W = w; H = h;
    // how many model units fit across, and where the model sits in the canvas
    const wide = w > 1100; frame = wide ? 41.6 * Math.max(1, 1440 / w) * (w / 1440) * (900 / h) ** 0 : Math.max(17.5, Math.min(27, w / 28)); shift = wide ? [-0.142, -0.035] : [0, -0.02];
    if (!wide) frame = Math.max(frame, (19.6 * w) / h);
    frame = wide ? (h / 900) * 26 * (w / h) * Math.max(1, 1380 / w) : frame;
    camera.setViewOffset(w, h, shift[0] * w, shift[1] * h, w, h);
  });
  const narrow = () => W <= 1100;
  const tgt = new Vector3(), v = new Vector3(), out = spots.map(() => ({ x: 0, y: 0 }));
  function place() {
    const az = rad(MathUtils.clamp(cam.az + drag.az + ptr.sx * 5, -4, 62)), el = rad(cam.el - ptr.sy * 2.5 + scroll * 7), dist = frame / cam.zoom / camera.aspect / 2 / Math.tan(rad(camera.fov / 2));
    tgt.set(cam.tx, cam.ty, cam.tz);
    camera.position.set(tgt.x + dist * Math.sin(az) * Math.cos(el), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(az) * Math.cos(el)); camera.lookAt(tgt);
    camera.near = Math.max(1, dist - 40); camera.far = dist + 60; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    rig.position.y = cam.lift;
    spots.forEach((q, i) => { v.copy(q.at); v.y += cam.lift; v.project(camera); out[i].x = (v.x * 0.5 + 0.5) * W; out[i].y = (-v.y * 0.5 + 0.5) * H; });
    onProject(out, W, H);
  }
  const base = () => (narrow() ? { tx: 7.6, ty: 3.6, tz: -3 } : { tx: 9.2, ty: 2.9, tz: -3 });
  s.onFrame((dt, t) => {
    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 4); ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 4);
    if (!drag.on) { drag.az += drag.v * dt; drag.v *= Math.exp(-dt * 4); }
    if (cloud) cloud.position.x = 11.4 + Math.sin(t * 0.35) * 0.25;
    water.update(reduced ? 3.1 : t); place();
    return !reduced;
  });
  Object.assign(cam, base());

  // drag to turn: only horizontal movement is taken, the page still scrolls
  let px = 0, pt = 0;
  canvas.addEventListener('pointerdown', (e) => { drag.on = true; px = e.clientX; pt = e.timeStamp; drag.v = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag.on) return; const d = (px - e.clientX) * 0.16; drag.az = MathUtils.clamp(drag.az + d, -34, 32); drag.v = (d / Math.max(8, e.timeStamp - pt)) * 500; px = e.clientX; pt = e.timeStamp; s.invalidate(); });
  const end = () => { drag.on = false; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  await s.start(); if (!reduced) { water.amount.fill(1); water.update(1); await warm(s); water.amount.fill(0); }
  return {
    ...s, water, cam,
    pointer(x, y) { ptr.x = x; ptr.y = y; }, scroll(k) { scroll = k; s.invalidate(); },
    intro(onSpot) {
      if (reduced) { water.amount.fill(1); spots.forEach((_, i) => onSpot(i)); s.invalidate(); return; }
      const tl = gsap.timeline();
      tl.from(cam, { az: home.az + 26, el: home.el + 9, zoom: 0.84, lift: -2.2, duration: 1.7, ease: 'power3.out' }, 0).fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'none' }, 0);
      spots.forEach((_, i) => { const a = 0.55 + i * 0.42; tl.to(water.amount, { [i]: 1, duration: [1.5, 1.5, 1.8, 1.9, 2.2][i], ease: 'power1.out' }, a).call(() => onSpot(i), null, a + 0.12); });
      return tl;
    },
    focus(i) {
      active = i; const q = i < 0 ? { ...home, ...base() } : { ...spots[i].view, tx: spots[i].view.to.x, ty: spots[i].view.to.y, tz: spots[i].view.to.z, zoom: spots[i].view.zoom * (narrow() ? 0.62 : 0.8) };
      const go = { az: q.az, el: q.el, zoom: q.zoom, tx: q.tx, ty: q.ty, tz: q.tz };
      if (reduced) { Object.assign(cam, go); drag.az = 0; s.invalidate(); return; }
      gsap.to(cam, { ...go, duration: 1.15, ease: 'power3.inOut', overwrite: true }); gsap.to(drag, { az: 0, v: 0, duration: 0.8 });
      if (i >= 0) gsap.fromTo(water.amount, { [i]: 0.12 }, { [i]: 1, duration: 2, delay: 0.5, ease: 'power1.out' });
    },
  };
}
