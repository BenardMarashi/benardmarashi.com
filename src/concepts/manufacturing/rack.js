// The stock rack: real bar ends, faced off in a lathe, so the light sweeps round them as you move.
import { DirectionalLight, Euler, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { createStage, reduced } from '../stage3d.js';
import { metal, studio } from './metal.js';
import { hole, lathe, ngon, prism } from './geo.js';

const { clamp, damp } = MathUtils, BAY = 2.4;
const STOCK = [['#8d9596', 0.34, 'c'], ['#aeb5b5', 0.15, 'c'], ['#ccd3d5', 0.23, 'h'], ['#e3e7e8', 0.26, 's'], ['#c2851a', 0.19, 'h'], ['#b56c3c', 0.27, 'c']];

export default async function rack() {
  const canvas = document.getElementById('rk'), tabs = [...document.querySelectorAll('.bays button')], select = document.getElementById('mat');
  const s = await createStage(canvas, { fov: 16, near: 4, far: 60, exposure: 0.88, environment: 1 });
  studio(s.renderer, s.scene, { room: '#6d8176', lift: 0.9, front: 1 });
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), one = new Vector3(1, 1, 1);
  const bays = STOCK.map(([c, r, k], i) => {
    const R = r * 100, L = 420, geo = k == 'c' ? lathe([[0, 0.01], [0, R - 0.4, R * 0.06], [L, R - 0.4]], { seg: 56 }) : prism([k == 'h' ? ngon(6, R * 0.93, Math.PI / 6) : ngon(4, R - 0.5, 0)], 0, L, { b0: R * 0.05, b1: 0, back: false, crease: 0.95 });
    geo.scale(0.01, 0.01, -0.01); const ix = geo.index.array; for (let j = 0; j < ix.length; j += 3) { const t = ix[j]; ix[j] = ix[j + 1]; ix[j + 1] = t; } const nz = geo.attributes.normal; for (let j = 0; j < nz.count; j++) nz.setZ(j, -nz.getZ(j));
    const spots = [], w = 2.2;
    if (k == 's') { const n = 4, st = w / n; for (let y = 0; y < 5; y++) for (let x = 0; x < n - (y == 4 ? 2 : 0); x++) spots.push([st * (x + 0.5), r + y * 2 * r]); }
    else { const dx = k == 'h' ? 2 * r * 0.935 : 2 * r, n = Math.floor(w / dx + 0.02), st = w / n, dy = k == 'h' ? r * 0.935 * Math.sqrt(3) : Math.sqrt(Math.max(0, 4 * r * r - (st / 2) ** 2)), rows = Math.floor((2.78 - 2 * r) / dy) + 1;
      for (let y = 0; y < rows; y++) for (let x = 0; x < n - (y % 2); x++) if (y < rows - 1 || (x > 0 && rnd() > 0.35)) spots.push([st * (x + 0.5 + (y % 2) / 2), r + y * dy]); }
    const mat = metal(c, { roughness: 0.27, marks: 0.09, stretch: 0.6, pitch: 7 }), mesh = new InstancedMesh(geo, mat, spots.length); mesh.castShadow = mesh.receiveShadow = true;
    // Grain is laid out in object space, which is in hundredths of the hero parts here, hence the finer pitch.
    spots.forEach(([x, y], j) => { e.set((rnd() - 0.5) * 0.035, (rnd() - 0.5) * 0.035, 0); mesh.setMatrixAt(j, m4.compose(p.set(i * BAY + 0.1 + x, y, -(rnd() ** 2) * 0.22), q.setFromEuler(e), one)); });
    s.scene.add(mesh); return mesh;
  });
  const steel = new MeshStandardMaterial({ color: '#b82710', roughness: 0.55, metalness: 0.15 }), frame = new Group(); s.scene.add(frame);
  const slots = []; for (let y = 14; y < 330; y += 24) slots.push(hole(2.3, 0, y, 16));
  const post = prism([[[-5, -12], [5, -12], [5, 345], [-5, 345]], ...slots], -8, 0, { b0: 0.8, b1: 0.8, holeAo: () => 0.2 }).scale(0.01, 0.01, 0.01), arm = prism([[[0, -11], [BAY * 600, -11], [BAY * 600, -1], [0, -1]]], -400, 6, { b0: 0.8, b1: 0.8 }).scale(0.01, 0.01, 0.01);
  for (let i = 0; i <= 6; i++) { const o = new Mesh(post, steel); o.position.set(i * BAY, 0, 0.14); frame.add(o); const b = new Mesh(prism([[[-4, -12], [4, -12], [4, 345], [-4, 345]]], -388, -380, { b0: 0.8, b1: 0.8 }).scale(0.01, 0.01, 0.01), steel); b.position.set(i * BAY, 0, 0.1); frame.add(b); }
  frame.add(new Mesh(arm, steel)); frame.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  const back = new Mesh(new PlaneGeometry(30, 8), new MeshStandardMaterial({ color: '#0b1c18', roughness: 1 })); back.position.set(7.2, 1.6, -4); s.scene.add(back);
  const key = new DirectionalLight('#fff3e2', 1.3); key.castShadow = true; key.position.set(2, 8, 9); key.target.position.set(7.2, 1, -1); key.shadow.mapSize.set(4096, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -9, right: 9, top: 4, bottom: -4, near: 1, far: 24 }); s.scene.add(key, key.target);

  let W = 1, H = 1, phone = false, pick = 0, x = 0.3, want = 0.3, cam = 0.5; const out = STOCK.map(() => 0);
  s.onResize((w, h) => { W = w; H = h; phone = w < 760; });
  s.onFrame((dt) => {
    const goal = pick, k = reduced ? 1 : 0; let live = false;
    const go = (a, b, r) => { const v = k ? b : damp(a, b, r, dt); if (Math.abs(v - b) > 0.0008) { live = true; return v; } return b; };
    x = go(x, want, 5); cam = go(cam, goal, 6); out.forEach((v, i) => { out[i] = go(v, i == pick ? 1 : 0, 7); bays[i].position.z = out[i] * 0.42; });
    s.scene.environmentRotation.set(0, x * 1.7 - 0.85, 0);
    const view = phone ? BAY * 1.24 : Math.max(14.4, W / 100 * (14.4 / Math.max(14.4, W / 100))), scale = W / view, hh = H / scale, dist = hh / 2 / Math.tan(8 * Math.PI / 180), cx = phone ? (cam + 0.5) * BAY : 7.2, cy = hh / 2 - 0.115;
    const dx = (x - 0.5) * (phone ? 0.5 : 2.6), dy = 0.35; s.camera.position.set(cx + dx, cy + dy, dist + 0.14); s.camera.near = dist * 0.4; s.camera.far = dist + 14; s.camera.rotation.set(0, 0, 0); s.camera.setViewOffset(W, H, -dx * scale, dy * scale, W, H);
    s.camera.updateProjectionMatrix(); return live;
  });
  const choose = (i, user) => { pick = i; tabs.forEach((t, j) => t.setAttribute('aria-pressed', j == i)); if (user && select) { select.selectedIndex = i; select.dispatchEvent(new Event('change')); } s.invalidate(); };
  tabs.forEach((t, i) => t.addEventListener('click', () => choose(i, true)));
  if (!reduced) {
    canvas.parentElement.addEventListener('pointermove', (ev) => { if (ev.pointerType != 'touch') { want = ev.clientX / innerWidth; s.invalidate(); } });
    addEventListener('scroll', () => { const r = canvas.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { want = clamp(1 - (r.top + r.height / 2) / innerHeight, 0, 1); s.invalidate(); } }, { passive: true });
  }
  choose(0); await s.start(); canvas.dataset.tris = s.renderer.info.render.triangles;
}
