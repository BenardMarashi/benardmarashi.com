import * as THREE from 'three';
import { createStage, reduced } from '../stage3d.js';
import { dress, skyEnvironment, groundShadow, clamp, unpack } from './model.js';

const NOW = 8, END = 12.8, WEEKS = 68, H = 4.3;
const MT = 41, HUBX = 22, HUBZ = -5.2;
const status = (d) => d < 1 ? 'Not started' : d < 2.2 ? 'Bolting up steel' : d < 3.3 ? 'Deck and concrete' : d < 4.3 ? 'Ducts and pipe' : d < 5.2 ? 'Outside walls' : d < 6.4 ? 'Glass going in' : d < 8.8 ? 'Fit-out' : 'Finished';

export async function hero(root) {
  const canvas = root.querySelector('canvas'), range = root.querySelector('#build'), week = root.querySelector('#week'), note = root.querySelector('#note');
  const list = root.querySelector('.levels'), wires = root.querySelector('.wires');
  const S = { value: reduced ? NOW : 0.2 }, rest = { value: reduced ? 1 : 0 };
  // level labels: real HTML, so they stay sharp and readable
  const rows = [...Array(7).keys()].reverse().map((k) => {
    const li = document.createElement('li'); li.innerHTML = `<b>Level ${k + 1}</b><span></span>`; list.append(li);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); wires.append(line);
    return { k, li, text: li.lastChild, line, p: new THREE.Vector3(40.9, .45 + k * H + H * .45, .2), last: '' };
  });
  const NOTES = ['Footings', 'Slab on grade', 'Stair core and first steel'];
  function words() {
    const s = S.value;
    for (const r of rows) { const t = status(s >= 12.75 ? 99 : s - r.k); if (t !== r.last) { r.text.textContent = r.last = t; r.li.classList.toggle('off', t === 'Not started'); } }
    week.textContent = `Week ${Math.round(s / END * WEEKS)} of ${WEEKS}`;
    note.textContent = s < .8 ? NOTES[0] : s < 1 ? NOTES[1] : s < 2 ? NOTES[2] : s < 8.35 ? `Steel at level ${Math.min(7, Math.floor(s))}` : s < 9.2 ? 'Steel topped out' : s < 10.4 ? 'Roof going on' : s < 11.4 ? 'Rooftop units set' : s < 12.75 ? 'Last glass, then fit-out' : 'Ready to hand over';
    range.value = s; range.style.setProperty('--p', `${s / END * 100}%`); range.setAttribute('aria-valuetext', `${week.textContent}: ${note.textContent}`);
  }
  words();

  const st = await createStage(canvas, { fov: 15, near: 60, far: 460, exposure: 1.06, environment: .62, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = st;
  scene.environment = skyEnvironment(renderer);
  const gltf = await st.load(await unpack('/work/models/construction.gz.glb'));
  const n = {}; for (const o of [...gltf.scene.children]) n[o.name] = o;
  for (const k in n) { const m = n[k].isMesh ? n[k] : n[k].children[0]; dress(m, { glass: k === 'glass', S, rest }); }
  const world = new THREE.Group(); world.add(n.site, n.glass); scene.add(world);
  // compressed nodes carry their own scale and offset, so each moving part hangs from a clean pivot
  const pivot = (node, x, y, z) => { const g = new THREE.Group(); node.position.x -= x; node.position.y -= y; node.position.z -= z; g.position.set(x, y, z); g.add(node); return g; };
  n.cage = pivot(n.cage, 43.6, 0, 20); world.add(n.cage);
  // the crane turns about its mast
  const crane = new THREE.Group(); crane.position.set(HUBX, 0, HUBZ); world.add(crane);
  const jibY = MT + 1.45;
  for (const k of ['craneTop', 'trolley', 'load', 'ropes']) { n[k] = pivot(n[k], k === 'craneTop' ? HUBX : HUBX - 34, k === 'craneTop' ? MT : jibY, HUBZ); n[k].position.x -= HUBX; n[k].position.z = 0; crane.add(n[k]); }
  const shade = groundShadow(60, 46, .34); shade.position.set(23.500, -8.6, 16); world.add(shade);

  const sun = new THREE.DirectionalLight(0xfff0dc, 3.7); sun.position.set(-22, 88, 74); sun.target.position.set(22, 8, 14);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -56, right: 56, top: 56, bottom: -44, near: 10, far: 190 });
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbfd8e6, .55); fill.position.set(80, 40, -10); scene.add(fill);
  renderer.shadowMap.autoUpdate = false;

  // camera: a long lens, model placed in the right of the picture on wide screens
  const aim = new THREE.Vector3(22, 13, 14), view = { az: Math.PI / 4, el: .56, daz: 0, tx: 0, ty: 0, x: 0, y: 0, scroll: 0 };
  let W = 1, Hh = 1, dist = 200;
  st.onResize((w, h) => {
    W = w; Hh = h; const wide = w > 900;
    const ppm = wide ? Math.min(9.55 * w / 1440, 12.6, h / 88) : Math.min(w / 73, h / 72);
    dist = h / (2 * Math.tan(camera.fov * Math.PI / 360) * ppm); camera.near = dist - 90; camera.far = dist + 110;
    const cx = wide ? w * .5 + Math.min(w, 1700) * .196 : w * .5, cy = h * (wide ? .535 : .6);
    camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
  });
  function look() {
    const a = view.az + view.daz + view.x * .05, e = view.el + view.y * .03 + view.scroll * .16;
    camera.position.set(aim.x + Math.sin(a) * Math.cos(e) * dist, aim.y + Math.sin(e) * dist, aim.z + Math.cos(a) * Math.cos(e) * dist);
    camera.lookAt(aim);
  }
  const v = new THREE.Vector3();
  function labels() {
    if (W <= 900) return;
    const box = list.getBoundingClientRect(), host = canvas.getBoundingClientRect(), x1 = box.left - host.left - 8;
    rows.forEach((r) => {
      v.copy(r.p); v.project(camera); const x = (v.x * .5 + .5) * W, y = (.5 - v.y * .5) * Hh, b = r.li.getBoundingClientRect(), y1 = b.top - host.top + 9;
      r.line.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${(x1 - 14).toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`);
      r.line.style.opacity = S.value - r.k >= 1 ? 1 : 0;
    });
  }
  // input
  let target = null, lastDaz = 0, drag = null;
  range.addEventListener('input', () => { intro = null; target = +range.value; st.invalidate(); });
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, d: lastDaz }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) lastDaz = clamp(drag.d - (e.clientX - drag.x) * .004, -.62, .62);
    else if (e.pointerType === 'mouse') { view.tx = e.clientX / innerWidth - .5; view.ty = e.clientY / innerHeight - .5; }
    st.invalidate();
  });
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, () => { drag = null; });
  addEventListener('scroll', () => { view.scroll = clamp(scrollY / 900, 0, 1); st.invalidate(); }, { passive: true });

  let intro = reduced ? null : 0, t0 = 0, frame = 0;
  st.onFrame((dt) => {
    let building = false;
    if (intro !== null) { intro = Math.min(1, intro + dt / 2.6); const e = 1 - (1 - intro) ** 1.9; S.value = .2 + (NOW - .2) * e; if (intro >= 1) intro = null; building = true; }
    else if (target !== null) { const d = target - S.value; S.value += d * (reduced ? 1 : 1 - Math.exp(-dt * 9)); building = true; if (Math.abs(d) < .004) { S.value = target; target = null; } }
    if (building) words();
    if (!reduced) t0 += dt;
    const swing = Math.sin(t0 * .16) * .3, out = 30 + Math.sin(t0 * .11 + 1) * 8, reach = S.value > 9.2 ? clamp(1 - (S.value - 9.2) * .7, .35, 1) : 1, drop = reach + (.5 - .5 * Math.cos(t0 * .19)) * .5 * clamp(9.2 - S.value, 0, 1);
    crane.rotation.y = .74 + swing;
    const x = -out; n.trolley.position.x = n.ropes.position.x = n.load.position.x = x;
    n.ropes.scale.y = drop; n.load.position.y = jibY - 4.6 * (drop - 1); n.load.rotation.y = Math.sin(t0 * .23) * .22 + .1;
    crane.visible = S.value > 1.15; n.cage.visible = S.value > 1.4 && S.value < 11.2;
    const top = clamp(S.value - 2.2, 0, 6) * H; n.cage.position.y = top * (.5 - .5 * Math.cos(t0 * .35 + 2.2));
    const k = 1 - Math.exp(-dt * 5); view.daz += (lastDaz - view.daz) * (reduced ? 1 : k); view.x += (view.tx - view.x) * k; view.y += (view.ty - view.y) * k;
    look(); camera.updateMatrixWorld(); labels();
    { const r = building ? 0 : 1; if (rest.value !== r) { rest.value = reduced ? 1 : clamp(rest.value + (r ? dt * 2.2 : -dt * 8), 0, 1); renderer.shadowMap.needsUpdate = true; } }
    if (building || frame++ % 5 === 0) renderer.shadowMap.needsUpdate = true;
    return !reduced || building;
  });
  look();
  await st.start();
  root.dataset.ready = '';
}
