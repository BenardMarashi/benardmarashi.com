// The live model behind the photograph. Loaded the first time somebody turns the house; it shares its camera with the picture (pose.js).
import { CanvasTexture, DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping, PlaneGeometry, ShadowMaterial } from 'three';
import { createStage, reduced, small } from '../stage3d.js';
import { DIST } from './pose.js';
import { applyBaked, lightTexture } from './light.js';
import { warm } from './warm.js';
import { createWater } from './water.js';

const rad = MathUtils.degToRad;

export async function createHouse(canvas, { pose, onDraw }) {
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
  const water = createWater({ X1: 23.2, few: small }); rig.add(water.root); water.amount.fill(1);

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

  let W = 1, H = 1, awake = true;
  s.onResize((w, h) => { W = w; H = h; });
  s.onFrame((dt, t) => {
    const p = pose(dt, W, H), az = rad(p.az), el = rad(p.el), f = p.frame;
    camera.position.set(9.2 + DIST * Math.sin(az) * Math.cos(el), 2.9 + DIST * Math.sin(el), -3 + DIST * Math.cos(az) * Math.cos(el)); camera.lookAt(9.2, 2.9, -3);
    camera.near = DIST - 40; camera.far = DIST + 60; camera.fov = MathUtils.radToDeg(2 * Math.atan(H / 2 / f.k)); camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - f.x, H / 2 - f.y, W, H); camera.updateMatrixWorld();
    if (cloud) cloud.position.x = 11.4 + Math.sin(t * 0.35) * 0.25;
    water.update(reduced ? 3.1 : t); onDraw();
    return awake && !reduced;
  });
  await s.start(); await warm(s);
  return { wake(on) { awake = on; if (on) s.invalidate(); }, invalidate: s.invalidate };
}
