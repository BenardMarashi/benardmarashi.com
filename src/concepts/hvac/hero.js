import * as THREE from 'three';
import { createStage, reduced } from '../stage3d.js';
import { uniforms, breath, snowfall, clamp } from './model.js';
import { makePicture, STEP, DIST, YAW, PITCH, AIM_Z } from './photo.js';
import { t as tt } from '../lang.js';

const COLD = .2;
// where warm air leaves the ducts, and how far along the run each register sits
const D = 5.2, SPOTS = [[.78, .3, 3.05, 0, .1], [6.2, .3, 3.05, 0, .26], [9.2, .3, 3.05, 0, .39], [3.5, 4.86, D - .2, -1, .42], [4.1, 4.86, D - .2, 1, .43], [10.5, 3.05, 1.35, 0, .6]];
const ROOM = [1, 2, 3, 4, 5, 6];
const TAGS = [[tt('Furnace', 'Kaldaja'), 1.55, 1], [tt('Water heater', 'Bojleri'), 4.87, 4], [tt('Sump pump', 'Pompa'), 8.4, 0]];

export async function hero(root) {
  const canvas = root.querySelector('canvas'), box = root.querySelector('.tags'), buttons = [...root.querySelectorAll('.legend button')];
  const st = await createStage(canvas, { fov: 19, near: 10, far: 110, exposure: 1.04, environment: .5, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = st, U = uniforms(), px = { value: 1 };
  scene.add(breath(SPOTS, U), snowfall(innerWidth < 760 ? 420 : 900, U, px));
  const picture = await makePicture({ scene, renderer, U, small: innerWidth <= 1000 });

  const aim = new THREE.Vector3(5.4, 2.7, AIM_Z), view = { az: YAW, el: PITCH, daz: 0 };
  let W = 1, H = 1;
  st.onResize((w, h) => {
    W = w; H = h; const wide = w > 1000, ppm = wide ? Math.min(w / 1440 * 57, h / 15.5, 74) : Math.min(w / 13.3, h / 14.2);
    // the eye stays where the picture was taken from; only the lens changes with the window
    const real = ppm * .97; camera.fov = 2 * Math.atan(h / 2 / (real * DIST)) * 180 / Math.PI; camera.near = DIST - 24; camera.far = DIST + 46;
    const cx = wide ? w * .5 + Math.min(w, 1760) * .186 : w * .5, cy = h * (wide ? 0.512 : .52);
    camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); picture.put(cx, cy, real, w, h); px.value = renderer.getPixelRatio() * h / 900 * (wide ? 1 : 1.5);
  });
  const tags = TAGS.map(([s, x, sys]) => { const e = document.createElement('span'); e.textContent = s; box.append(e); return { e, sys, p: new THREE.Vector3(x, -2.92, D + .02) }; });
  const v = new THREE.Vector3();
  function look() {
    const a = view.az + view.daz, e = view.el, dist = DIST;
    camera.position.set(aim.x + Math.sin(a) * Math.cos(e) * dist, aim.y + Math.sin(e) * dist, aim.z + Math.cos(a) * Math.cos(e) * dist); camera.lookAt(aim); camera.updateMatrixWorld();
    for (const t of tags) { v.copy(t.p).project(camera); t.e.style.transform = `translate(${((v.x * .5 + .5) * W).toFixed(1)}px,${((.5 - v.y * .5) * H).toFixed(1)}px) translate(-50%,-50%)`; }
  }
  // legend: one system at a time
  let sel = 0;
  function show(s) {
    sel = s; if (s) U.uSel.value = s; buttons.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.s === s)); root.querySelector('.legend').classList.toggle('one', !!s);
    tags.forEach((t) => { t.e.style.opacity = !s || t.sys === s ? 1 : .35; }); st.invalidate();
  }
  buttons.forEach((b) => b.addEventListener('click', () => show(sel === +b.dataset.s ? 0 : +b.dataset.s)));

  let turn = 0, drag = null, still = 0; const settle = () => { turn = Math.round(turn / STEP) * STEP; }; // come to rest on a rendered angle
  const fetchTurns = () => picture.reach(() => { if (drag) turn = clamp(drag.want, ...picture.range); st.invalidate(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !navigator.connection?.saveData) fetchTurns(); }, { once: true }); // a mouse over the house may well drag it
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, d: turn, want: turn }; fetchTurns(); canvas.setPointerCapture(e.pointerId); }); // a drag that began before the pictures came catches up
  canvas.addEventListener('pointermove', (e) => { if (drag) { drag.want = drag.d - (e.clientX - drag.x) * .003; turn = clamp(drag.want, ...picture.range); still = 0; st.invalidate(); } });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { if (!drag) return; drag = null; settle(); st.invalidate(); });

  const room = U.uRoom.value; let clock = -.35; // let the picture fade in first
  const seg = (a, b) => clamp((clock - a) / (b - a), 0, 1);
  function heat() {
    U.uFire.value = seg(.1, .45); const k = seg(.35, 2.3); U.uWarm.value = k * k * (3 - 2 * k) * .35 + k * .72; // gather speed, then arrive
    ROOM.forEach((r, i) => { const q = clamp((U.uWarm.value - SPOTS[i][4]) / .2, 0, 1); room[r] = COLD + (1 - COLD) * (1 - (1 - q) ** 2); });
    room[0] = .3 + .7 * (room[1] + room[4]) / 2; room[7] = .62 + .38 * U.uFire.value;
  }
  if (reduced) { clock = 9; U.uTime.value = 7.3; }
  heat();
  st.onFrame((dt) => {
    if (drag && (still += dt) > .18) settle();
    if (!reduced) { U.uTime.value += dt; if (clock < 3) { clock += dt; heat(); } }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6), i = sel ? 1 : 0; U.uIso.value += (i - U.uIso.value) * k; if (Math.abs(i - U.uIso.value) < .003) U.uIso.value = i;
    if (clock >= 3) view.daz += (turn - view.daz) * k; if (Math.abs(turn - view.daz) < .0004) view.daz = turn; // the turned pictures are of a warm house
    picture.turn = view.daz; look(); return !reduced || !!drag || view.daz !== turn;
  });
  look(); await st.start(); root.dataset.ready = '';
  return { show };
}
