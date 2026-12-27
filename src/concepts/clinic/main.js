import { AdditiveBlending, BoxGeometry, CanvasTexture, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, NoColorSpace, Raycaster, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3 } from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createStage, reduced, small } from '../stage3d.js';
import { AIM, DIST, PITCH_, YAW, makePicture } from './photo.js';
import { MAX, STEP } from './turn.js';
import { lamps, bulbs } from './points.js';
import './drawings.js';
import './sections.js';
import { t as tt } from '../lang.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const canvas = $('#model'), site = $('#site'), labels = $('#labels'), hero = $('.hero');
const PITCH = 2.96, SCALE = 4 * Math.PI; // the lightmaps store light / 4
// name, label, floor, left edge, width
const ROOMS = [
  ['R0_wait', tt('Waiting room', 'Dhoma e pritjes'), 0, 0.08, 5.51], ['R0_desk', tt('Front desk', 'Recepsioni'), 0, 5.75, 5.51], ['R0_lab', tt('Lab: most blood results in a day', 'Laborator: analizat e gjakut brenda ditës'), 0, 12.58, 5.74],
  ['R1_exam', tt('Exam rooms, second floor', 'Dhomat e vizitave, kati i dytë'), 1, 5.75, 5.51], ['R1_kids', tt('Room for kids', 'Dhoma e fëmijëve'), 1, 12.58, 5.74], ['R2_office', tt('Doctors’ office', 'Zyra e mjekëve'), 2, 12.58, 5.74],
];
const lit = Object.fromEntries(ROOMS.map((r) => [r[0], { v: 1, on: true }]));
const amb = { spill: 1, bulbs: 1, cab: 1, street: 1 };
let wake = () => {};

function setRoom(name, on, dur = .5) {
  const r = lit[name]; r.on = on; r.tag.setAttribute('aria-pressed', on);
  gsap.killTweensOf(r);
  if (reduced || !dur) { r.v = on ? 1 : 0; wake(); return; }
  if (on) gsap.timeline({ onUpdate: wake }).to(r, { v: .75, duration: .05 }).to(r, { v: .2, duration: .07 }).to(r, { v: 1.12, duration: .12 }).to(r, { v: 1, duration: dur });
  else gsap.to(r, { v: 0, duration: .22, onUpdate: wake });
}
for (const [name, text] of ROOMS) {
  const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span>${text}</span>`; b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', `${text}, ${tt('light', 'drita')}`);
  b.onclick = () => setRoom(name, !lit[name].on);
  labels.append(b); lit[name].tag = b;
}

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

async function start() {
  const s = await createStage(canvas, { fov: 19, exposure: 1.0, environment: 0.16, shadows: false, toneMapping: NeutralToneMapping });
  const { scene, camera, renderer } = s;
  const pic = await makePicture({ scene, renderer, rooms: ROOMS, pitch: PITCH, small, invalidate: s.invalidate }).catch((e) => { console.info('picture unavailable', e); return null; });
  const model = new Group(); model.visible = false; scene.add(model);
  const mats = {}, halos = {}; let cab = null, bulbMat = null, live = null;
  // ---- the live model: only fetched when the pictures, or the turned ones, are missing
  const wantLive = () => live ??= build().catch((e) => { console.info('live model unavailable', e); live = null; });
  async function build() {
  const tl = new TextureLoader();
  const names = [...ROOMS.map((r) => r[0]), 'Shell', 'Street'];
  const [gltf, ...maps] = await Promise.all([s.load('/work/models/clinic.glb'), ...names.map((n) => tl.loadAsync(`/work/clinic-tex-${n}.webp`))]);
  model.add(gltf.scene);
  cab = gltf.scene.getObjectByName('Cab');
  for (const o of [...gltf.scene.children]) {
    const map = maps[names.indexOf(o.name)];
    if (map) { map.flipY = false; map.colorSpace = SRGBColorSpace; map.channel = 0; map.anisotropy = 8; }
    const set = mats[o.name] = { lit: [], glow: [], screen: [] };
    o.traverse((m) => {
      if (!m.isMesh) return;
      const kind = m.material.name;
      if (kind === 'glow' || kind === 'screen') { m.material = new MeshBasicMaterial({ vertexColors: true }); set[kind].push(m.material); return; }
      m.material = new MeshStandardMaterial({ vertexColors: true, roughness: { satin: .3, metal: .28, leafy: .7 }[kind] ?? .82, metalness: kind === 'metal' ? .35 : 0, lightMap: map ?? null, side: kind === 'leafy' ? 2 : 0 });
      if (kind === 'metal' || kind === 'satin') { m.material.envMap = scene.environment; m.material.envMapIntensity = .34; }
      set.lit.push(m.material);
    });
  }
  // the lift is lit from its own ceiling panel
  for (const m of mats.Cab.lit) { m.emissive = new Color('#ffb765'); m.emissiveIntensity = 0; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); }; }

  // soft halos round the lamps, bulbs on the terrace
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(.18, 'rgba(255,196,110,.42)'); gr.addColorStop(.5, 'rgba(255,180,90,.1)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const halo = new CanvasTexture(c); halo.colorSpace = SRGBColorSpace;
  const glow = (key, p, size, a) => { const m = halos[key] ??= new SpriteMaterial({ map: halo, blending: AdditiveBlending, depthWrite: false, transparent: true }); m.userData.a = a; const sp = new Sprite(m); sp.position.set(...p); sp.scale.setScalar(size); model.add(sp); };
  for (const [n, x, y, z, r] of lamps) if (n !== 'R0_lab') glow(n, [x, y, z + .25], r * 5.6, .55);
  glow('street', [-1.3, 3.28, 1.6], 2.6, .9);
  for (const b of bulbs) glow('bulbs', b, .62, .8);
  bulbMat = new MeshBasicMaterial({ color: '#ffe2a0' }); const im = new InstancedMesh(new SphereGeometry(.045, 12, 10), bulbMat, bulbs.length), M = new Matrix4();
  bulbs.forEach((b, i) => im.setMatrixAt(i, M.makeTranslation(...b))); model.add(im);
  await renderer.compileAsync(model, camera, scene); for (const m of maps) renderer.initTexture(m); s.invalidate(); return true;
  }

  // what the pointer can hit
  const hit = ROOMS.map(([n, , f, x, w]) => { const m = new Mesh(new BoxGeometry(w, 2.56, 3.3)); m.position.set(x + w / 2, f * PITCH + 1.28, -1.65); m.updateMatrixWorld(true); m.userData.n = n; return m; });

  let W = 1, H = 1, px = 60, narrow = false, stacked = false;
  s.onResize((w, h) => {
    W = w; H = h; stacked = innerWidth <= 1100; narrow = innerWidth <= 760;
    px = narrow ? 37 : stacked ? w / 20.4 : Math.max(Math.min(64, w / 24.8), Math.min(72, w / 36));
    camera.position.z = 0; view();
    camera.near = 10; camera.far = 140;
  });
  const cam = { zoom: 1 };
  let spin = 0, spinTo = 0, pan = 0, panTo = 0, want = 0, shown = 1;
  const target = new Vector3();
  function view() {
    // the middle of the front wall sits at (bx, by) on screen, at px pixels a metre; the eye keeps its distance, so picture and model agree on every screen
    const bx = stacked ? .5 : .5507, by = narrow ? .90 : stacked ? .87 : .888, k = px * cam.zoom, yaw = YAW + spin;
    camera.fov = 2 * Math.atan(H / k / 2 / DIST) * 180 / Math.PI;
    target.set(AIM[0] + pan, AIM[1], AIM[2]);
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(PITCH_) * DIST, target.y + Math.sin(PITCH_) * DIST, target.z + Math.cos(yaw) * Math.cos(PITCH_) * DIST);
    camera.lookAt(target);
    camera.setViewOffset(W, H, (.5 - bx) * W, (.5 - by) * H + AIM[1] * k, W, H);
    camera.updateMatrixWorld(true);
    pic?.put(bx * W - pan * Math.cos(YAW) * k, by * H - AIM[1] * k, k, W, H);
  }
  const v = new Vector3();
  function overlay() {
    for (const [n, , f, x] of ROOMS) {
      v.set(x + .16, f * PITCH - .215, .1).project(camera);
      lit[n].tag.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px)`;
    }
    labels.style.setProperty('--fs', Math.max(11.5, Math.min(15, px * cam.zoom * .235)) + 'px');
  }
  const lift = { y: PITCH };
  let hover = '';
  s.onFrame((dt) => {
    spin = reduced ? spinTo : ease(spin, spinTo, 6, dt); pan = ease(pan, panTo, 9, dt);
    if (Math.abs(spin - spinTo) < .0004) spin = spinTo;
    const bad = pic?.turn.failed, was = shown;
    if (bad) { const rest = !model.children.length || (Math.abs(spin) < .004 && !spinTo); shown = rest ? Math.min(1, shown + dt / .4) : Math.max(0, shown - dt / .16); pic.opacity = shown; } // no turned pictures: the live model turns, the picture comes back at rest
    model.visible = !pic || (bad && shown < 1); view(); overlay(); if (!bad) pic?.turned(spin);
    let sum = 0; for (const [n] of ROOMS) sum += lit[n].v / 6;
    pic?.set(ROOMS.map(([n]) => lit[n].v), ROOMS.map(([n]) => +(hover === n && lit[n].on)), sum, amb.cab, lift.y);
    if (model.children.length && model.visible) {
    for (const [n] of ROOMS) {
      const r = lit[n], t = mats[n];
      for (const m of t.lit) m.lightMapIntensity = SCALE * (.035 + .965 * r.v) * (hover === n && r.on ? 1.14 : 1);
      for (const m of t.glow) m.color.setScalar(.12 + 2.1 * r.v);
      for (const m of t.screen) m.color.setScalar(.25 + .85 * r.v);
      if (halos[n]) halos[n].opacity = halos[n].userData.a * r.v;
    }
    const spill = Math.min(1.05, .3 + .7 * sum * amb.spill);
    for (const m of mats.Shell.lit) m.lightMapIntensity = SCALE * 1.25 * spill;
    for (const m of mats.Street.lit) m.lightMapIntensity = SCALE * 1.15 * (.45 + .55 * sum);
    for (const m of [...mats.Street.glow, ...mats.Shell.glow]) m.color.setScalar(1.5 * amb.street);
    for (const m of [...mats.Street.screen, ...mats.Shell.screen]) m.color.setScalar(.3 + .5 * sum);
    halos.street.opacity = .9 * amb.street; halos.bulbs.opacity = .8 * amb.bulbs; bulbMat.color.setRGB(.25 + 1.7 * amb.bulbs, .22 + 1.3 * amb.bulbs, .18 + .7 * amb.bulbs);
    for (const m of mats.Cab.lit) m.emissiveIntensity = .5 * amb.cab; for (const m of mats.Cab.glow) m.color.setScalar(.2 + 1.8 * amb.cab);
    cab.position.y = lift.y;
    }
    return shown !== was || (bad && shown < 1 && !spinTo) || Math.abs(spin - spinTo) > .0004 || Math.abs(pan - panTo) > .0006;
  });
  wake = s.invalidate;

  if (!reduced) {
    for (const [n] of ROOMS) lit[n].v = 0;
    Object.assign(amb, { bulbs: 0, cab: 0, street: 0 }); lift.y = 0; cam.zoom = .955;
    gsap.set('#labels button', { opacity: 0 });
  }
  if (!pic) await wantLive();
  await s.start(); view(); overlay(); s.invalidate();
  if (reduced) return;

  const on = (n, at) => tm.call(() => setRoom(n, true), null, at).to(lit[n].tag, { opacity: 1, duration: .3 }, at + .1);
  const tm = gsap.timeline({ delay: .15, onUpdate: wake });
  tm.to(cam, { zoom: 1, duration: 2.5, ease: 'power2.out' }, 0)
    .to(amb, { street: 1, duration: .15 }, .05).to(amb, { cab: 1, duration: .2 }, .3);
  on('R0_wait', .3); on('R0_desk', .52); on('R0_lab', .74);
  tm.to(lift, { y: PITCH, duration: .9, ease: 'sine.inOut' }, .7);
  on('R1_exam', 1.15); on('R1_kids', 1.37);
  tm.to(amb, { bulbs: 1, duration: .5 }, 1.6);
  on('R2_office', 1.8);

  // the lift answers whichever floor you point at
  let floor = 1;
  const call = (f) => { if (f === floor || tm.isActive()) return; floor = f; gsap.to(lift, { y: f * PITCH, duration: .7 + Math.abs(lift.y / PITCH - f) * .5, ease: 'sine.inOut', overwrite: true, onUpdate: wake }); };
  const ray = new Raycaster(), p = new Vector2();
  const at = (e) => { const r = canvas.getBoundingClientRect(); p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(p, camera); return ray.intersectObjects(hit)[0]?.object.userData.n ?? ''; };
  const point = (n) => { if (n === hover) return; lit[hover]?.tag.classList.remove('hot'); hover = n; lit[n]?.tag.classList.add('hot'); canvas.style.cursor = n ? 'pointer' : ''; if (n) call(+n[1]); wake(); };
  let down = null;
  // turning: the pictures are fetched when a mouse first moves over the building; a drag that began before they came catches up, and it rests on a rendered angle
  const range = () => (pic && !(pic.turn.failed && model.children.length) ? pic.turn.range : [-MAX, MAX]), snap = () => Math.round(want / STEP) * STEP, aim = () => { spinTo = Math.max(range()[0], Math.min(range()[1], down?.moved ? want : snap())); wake(); }, reach = () => { if (pic && !narrow) pic.turn.reach(() => { if (pic.turn.failed && down) wantLive().then(aim); aim(); }); };
  hero.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || down) return; if (!navigator.connection?.saveData) reach(); point(e.target === canvas ? at(e) : ''); });
  hero.addEventListener('pointerleave', () => point(''));
  canvas.addEventListener('pointerdown', (e) => { reach(); if (pic?.turn.failed && !narrow) wantLive().then(() => aim()); down = { x: e.clientX, s: spinTo, p: panTo, id: e.pointerId, moved: false }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return; const d = e.clientX - down.x;
    if (!down.moved && Math.abs(d) > 6) { down.moved = true; canvas.setPointerCapture(down.id); canvas.style.cursor = 'grabbing'; }
    if (!down.moved) return;
    if (narrow) panTo = Math.max(-5.2, Math.min(5.2, down.p - d / px)); else { want = Math.max(-MAX, Math.min(MAX, down.s - d / 700)); aim(); }
    wake();
  });
  const up = (e) => { if (!down) return; if (!down.moved && e.type === 'pointerup') { const n = at(e); if (n) { setRoom(n, !lit[n].on); call(+n[1]); } } down = null; if (!narrow) { want = pic?.turn.failed ? 0 : snap(); aim(); } canvas.style.cursor = ''; wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
}
start().catch((e) => { console.info('3D unavailable', e); canvas.hidden = labels.hidden = true; $('#still').hidden = false; });

if (!reduced) {
  gsap.to('.moon', { y: 60, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  gsap.fromTo('.st', { opacity: .35 }, { opacity: 1, duration: 1.4, repeat: 3, yoyo: true, ease: 'sine.inOut', stagger: { each: .09, from: 'random' } });
}
