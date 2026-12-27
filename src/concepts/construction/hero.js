import * as THREE from 'three';
import { createStage, reduced } from '../stage3d.js';
import { dress, skyEnvironment, clamp, unpack } from './model.js';
import { makePicture, DIST, AZ, EL, STEP } from './photo.js';
import { sq, t as tt } from '../lang.js';

const NOW = 8, END = 12.8, WEEKS = 68, H = 4.3;
const MT = 41, HUBX = 22, HUBZ = -5.2;
const status = (d) => sq ? (d < 1 ? 'Pa filluar' : d < 2.2 ? 'Montohet çeliku' : d < 3.3 ? 'Soleta dhe betoni' : d < 4.3 ? 'Kanale dhe tuba' : d < 5.2 ? 'Muret e jashtme' : d < 6.4 ? 'Vihet xhami' : d < 8.8 ? 'Rifiniturat' : 'I përfunduar') : d < 1 ? 'Not started' : d < 2.2 ? 'Bolting up steel' : d < 3.3 ? 'Deck and concrete' : d < 4.3 ? 'Ducts and pipe' : d < 5.2 ? 'Outside walls' : d < 6.4 ? 'Glass going in' : d < 8.8 ? 'Fit-out' : 'Finished';

export async function hero(root) {
  const canvas = root.querySelector('canvas'), range = root.querySelector('#build'), week = root.querySelector('#week'), note = root.querySelector('#note');
  const list = root.querySelector('.levels'), wires = root.querySelector('.wires');
  const S = { value: NOW };
  // level labels: real HTML, so they stay sharp and readable
  const rows = [...Array(7).keys()].reverse().map((k) => {
    const li = document.createElement('li'); li.innerHTML = `<b>${tt('Level', 'Kati')} ${k + 1}</b><span></span>`; list.append(li);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); wires.append(line);
    return { k, li, text: li.lastChild, line, p: new THREE.Vector3(40.9, .45 + k * H + H * .45, .2), last: '' };
  });
  const NOTES = sq ? ['Themelet', 'Soleta e bazës', 'Shkallët dhe çeliku i parë'] : ['Footings', 'Slab on grade', 'Stair core and first steel'];
  function words() {
    const s = S.value;
    for (const r of rows) { const t = status(s >= 12.75 ? 99 : s - r.k); if (t !== r.last) { r.text.textContent = r.last = t; r.li.classList.toggle('off', t === status(0)); } }
    week.textContent = `${tt('Week', 'Java')} ${Math.round(s / END * WEEKS)} ${tt('of', 'nga')} ${WEEKS}`;
    note.textContent = s < .8 ? NOTES[0] : s < 1 ? NOTES[1] : s < 2 ? NOTES[2] : s < 8.35 ? `${tt('Steel at level', 'Çeliku te kati')} ${Math.min(7, Math.floor(s))}` : s < 9.2 ? tt('Steel topped out', 'Çeliku arriti majën') : s < 10.4 ? tt('Roof going on', 'Po vihet çatia') : s < 11.4 ? tt('Rooftop units set', 'Klimat e çatisë u vendosën') : s < 12.75 ? tt('Last glass, then fit-out', 'Xhami i fundit, pastaj brendësia') : tt('Ready to hand over', 'Gati për dorëzim');
    range.value = s; range.style.setProperty('--p', `${s / END * 100}%`); range.setAttribute('aria-valuetext', `${week.textContent}: ${note.textContent}`);
  }
  words();

  const st = await createStage(canvas, { fov: 15, near: 60, far: 460, exposure: 1.02, environment: .62, shadows: false, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = st;
  scene.environment = skyEnvironment(renderer);
  // the building is a picture; only what moves over it is a model: the top of the crane, its load, and the hoist cage
  const [gltf, picture] = await Promise.all([unpack('/work/models/construction-crane.gz.glb').then((u) => st.load(u)), makePicture({ scene, renderer, small: innerWidth <= 900 })]);
  const n = {}; for (const o of [...gltf.scene.children]) n[o.name] = o;
  for (const k in n) dress(n[k].isMesh ? n[k] : n[k].children[0], { S: { value: 99 } });
  const world = new THREE.Group(); scene.add(world);
  // compressed nodes carry their own scale and offset, so each moving part hangs from a clean pivot
  const pivot = (node, x, y, z) => { const g = new THREE.Group(); node.position.x -= x; node.position.y -= y; node.position.z -= z; g.position.set(x, y, z); g.add(node); return g; };
  n.cage = pivot(n.cage, 43.6, 0, 20); world.add(n.cage);
  // the crane turns about its mast
  const crane = new THREE.Group(); crane.position.set(HUBX, 0, HUBZ); world.add(crane);
  const jibY = MT + 1.45;
  for (const k of ['craneTop', 'trolley', 'load', 'ropes']) { n[k] = pivot(n[k], k === 'craneTop' ? HUBX : HUBX - 34, k === 'craneTop' ? MT : jibY, HUBZ); n[k].position.x -= HUBX; n[k].position.z = 0; crane.add(n[k]); }

  const sun = new THREE.DirectionalLight(0xffe6c8, 3.5); sun.position.set(-22, 88, 74); sun.target.position.set(22, 8, 14); scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbfd8e6, .55); fill.position.set(80, 40, -10); scene.add(fill);

  // camera: a long lens, model placed in the right of the picture on wide screens
  const aim = new THREE.Vector3(22, 13, 14), view = { daz: 0 };
  let W = 1, Hh = 1;
  st.onResize((w, h) => {
    W = w; Hh = h; const wide = w > 900;
    const ppm = wide ? Math.min(9.55 * w / 1440, 12.6, h / 88) : Math.min(w / 73, h / 72);
    // the eye stays where the pictures were taken from; only the lens changes with the window
    camera.fov = 2 * Math.atan(h / 2 / (ppm * DIST)) * 180 / Math.PI; camera.near = DIST - 90; camera.far = DIST + 110;
    const cx = wide ? w * .5 + Math.min(w, 1700) * .196 : w * .5, cy = h * (wide ? .535 : .6);
    camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); picture.put(cx, cy, ppm, w, h, renderer.getPixelRatio());
  });
  function look() {
    const a = AZ + view.daz;
    camera.position.set(aim.x + Math.sin(a) * Math.cos(EL) * DIST, aim.y + Math.sin(EL) * DIST, aim.z + Math.cos(a) * Math.cos(EL) * DIST);
    camera.lookAt(aim);
  }
  const v = new THREE.Vector3();
  function labels() {
    // turned to the right, the yard comes up behind the words: they step back until the building faces front again
    const clear = W <= 900 ? '' : clamp(1 - (-view.daz - .07) / .1, 0, 1); list.style.opacity = wires.style.opacity = clear; if (W <= 900) return;
    const box = list.getBoundingClientRect(), host = canvas.getBoundingClientRect(), x1 = box.left - host.left - 8;
    rows.forEach((r) => {
      v.copy(r.p); v.project(camera); const x = (v.x * .5 + .5) * W, y = (.5 - v.y * .5) * Hh, b = r.li.getBoundingClientRect(), y1 = b.top - host.top + 9;
      r.line.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${(x1 - 14).toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`);
      r.line.style.opacity = S.value - r.k >= 1 ? 1 : 0;
    });
  }
  // input
  let target = null, turn = 0, drag = null, idle = 0;
  const mouse = (e) => e.pointerType === 'mouse' && !navigator.connection?.saveData;
  const stages = () => picture.build(target ?? S.value, () => { fresh = true; st.invalidate(); });
  const turns = () => picture.reach(() => { if (drag) turn = clamp(drag.want, ...picture.range); st.invalidate(); });
  const settle = () => { turn = Math.round(turn / STEP) * STEP; }; // come to rest on a rendered angle
  range.addEventListener('input', () => { intro = null; target = +range.value; turn = 0; stages(); st.invalidate(); });
  for (const k of ['pointerenter', 'pointerdown', 'focus']) range.addEventListener(k, stages);
  canvas.addEventListener('pointermove', (e) => { if (mouse(e)) turns(); }, { once: true });
  canvas.addEventListener('pointerdown', (e) => {
    turns(); if (S.value !== NOW && intro === null) { stages(); target = NOW; } // the building turns as it stands today
    drag = { x: e.clientX, d: turn, want: turn }; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => { if (drag) { drag.want = drag.d - (e.clientX - drag.x) * .0024; turn = clamp(drag.want, ...picture.range); idle = 0; st.invalidate(); } });
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, () => { if (!drag) return; drag = null; settle(); st.invalidate(); });

  let intro = reduced ? null : 0, t0 = 0, fresh = false;
  st.onFrame((dt) => {
    let building = false;
    if (intro !== null) { intro = Math.min(1, intro + dt / 2.6); const e = 1 - (1 - intro) ** 1.9; S.value = 1 + (NOW - 1) * e; if (intro >= 1) intro = null; building = true; }
    else if (target !== null) { const d = target - S.value; if (Math.abs(view.daz) < .03) S.value += d * (reduced ? 1 : 1 - Math.exp(-dt * 9)); building = true; if (Math.abs(d) < .004) { S.value = target; target = null; } }
    if (building) words();
    if (!reduced) t0 += dt;
    const swing = Math.sin(t0 * .16) * .3, out = 30 + Math.sin(t0 * .11 + 1) * 8, reach = S.value > 9.2 ? clamp(1 - (S.value - 9.2) * .7, .35, 1) : 1, drop = reach + (.5 - .5 * Math.cos(t0 * .19)) * .5 * clamp(9.2 - S.value, 0, 1);
    crane.rotation.y = .74 + swing;
    const x = -out; n.trolley.position.x = n.ropes.position.x = n.load.position.x = x;
    n.ropes.scale.y = drop; n.load.position.y = jibY - 4.6 * (drop - 1); n.load.rotation.y = Math.sin(t0 * .23) * .22 + .1;
    crane.visible = S.value > 1.15; n.cage.visible = S.value > 1.4 && S.value < 11.2;
    const top = clamp(S.value - 2.2, 0, 6) * H; n.cage.position.y = top * (.5 - .5 * Math.cos(t0 * .35 + 2.2));
    if (drag && (idle += dt) > .18) settle();
    const to = S.value === NOW ? turn : 0; view.daz += (to - view.daz) * (reduced ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(to - view.daz) < .0004) view.daz = to;
    if (building || fresh) { picture.stage = S.value; fresh = false; } picture.turn = view.daz;
    look(); camera.updateMatrixWorld(); labels();
    return !reduced || building || !!drag || view.daz !== to;
  });
  if (!reduced) { S.value = 1; words(); }
  picture.stage = S.value; look();
  await st.start();
  root.dataset.ready = '';
}
