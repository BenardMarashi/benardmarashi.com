import { NeutralToneMapping, DirectionalLight, HemisphereLight, Mesh, PlaneGeometry, ShadowMaterial, Vector3, VSMShadowMap } from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createStage, reduced } from '../stage3d.js';
import { buildArch } from './arch.js';
import { chart } from './chart.js';
import './sections.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const MODEL = '/work/models/dental.glb';
const mouth = $('#mouth'), canvas = $('#arch'), note = $('#note'), nums = $('#nums'), ll = $('#ll'), lc = $('#lc');
const state = { on: 14, hot: 0, line: 0 };

/* number buttons exist before the model does, so the chart always works */
const tags = [];
for (let n = 1; n <= 16; n++) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = n; b.setAttribute('aria-label', `Tooth ${n}, ${chart[n].name}`);
  b.style.opacity = 0;
  b.onclick = () => pick(n);
  b.onpointerenter = (e) => { if (e.pointerType === 'mouse') hover(n); };
  b.onpointerleave = () => hover(0);
  nums.append(b); tags[n] = b;
}
let wake = () => {};
function hover(n) {
  if (n === state.hot) return;
  tags[state.hot]?.classList.remove('hot'); tags[n]?.classList.add('hot');
  state.hot = n; canvas.classList.toggle('on', !!n); wake();
}
function pick(n, quiet) {
  tags[state.on].classList.remove('on'); tags[state.on].removeAttribute('aria-current');
  state.on = n; tags[n].classList.add('on'); tags[n].setAttribute('aria-current', 'true');
  const t = chart[n];
  $('h3', note).textContent = t.title; $('p', note).textContent = t.text; $('.step span', note).textContent = t.name;
  $('dl', note).innerHTML = t.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  if (!quiet && !reduced) { gsap.fromTo(state, { line: 0 }, { line: 1, duration: .45, ease: 'power2.out', onUpdate: wake }); gsap.fromTo(note, { y: 8 }, { y: 0, duration: .4, ease: 'power3.out' }); }
  wake();
}
note.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) pick((state.on - 1 + +b.dataset.d + 16) % 16 + 1); });
pick(14, true);

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

async function hero() {
  const s = await createStage(canvas, { fov: 22, exposure: 1.0, environment: 0.62, toneMapping: NeutralToneMapping });
  const { scene, camera } = s;
  s.renderer.shadowMap.type = VSMShadowMap;
  const arch = buildArch(await s.load(MODEL), { env: scene.environment });
  scene.add(arch.pivot);
  const key = new DirectionalLight('#fff6ee', 2.1);
  key.position.set(-5, 6.4, 11); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 11; key.shadow.blurSamples = 18; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 2, far: 26 });
  const glint = new DirectionalLight('#fff', .9); glint.position.set(5, 7, 8);
  scene.add(glint, key, new HemisphereLight('#fff', '#f08ca0', 0.3));
  const page = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ color: '#7a1736', opacity: 0.3 }));
  page.position.z = -1.05; page.receiveShadow = true; scene.add(page);

  let W = 1, H = 1, px = 1, cx = 0.5, cy = 0.5, narrow = false;
  s.onResize((w, h) => {
    W = w; H = h; narrow = w < 761;
    const stacked = innerWidth <= 1100;
    cx = stacked ? .5 : .562; cy = stacked ? .47 : .468;
    px = stacked ? Math.min(w / 8.9, h / 7.6) : Math.min(101, w / 9.5);
    hero.cx = cx; note.style.setProperty('--cx', cx);
    const tall = h / px;
    camera.position.set(0, 0, tall / 2 / Math.tan(camera.fov * Math.PI / 360));
    camera.near = 4; camera.far = camera.position.z + 14;
    camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h);
  });

  const REST = { x: 0.20, y: 0, z: 0 };
  const pose = { x: REST.x, y: REST.y, z: 0, s: 1, sh: 1, tags: 1, ink: 1, dy: 0 };
  let tx = 0, ty = 0, mx = 0, my = 0, spin = 0, spinTo = 0, scroll = 0, busy = false;

  const v = new Vector3(), hits = [];
  const project = (p) => { v.copy(p).applyMatrix4(arch.model.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const tmp = new Vector3();
  function overlay() {
    const mr = mouth.getBoundingClientRect(), nr = note.getBoundingClientRect();
    for (let n = 1; n <= 16; n++) {
      const t = arch.teeth[n];
      const [x, y] = project(tmp.copy(t.at).addScaledVector(t.out, t.d / 2 + (narrow ? .42 : .5)));
      tags[n].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      tags[n].style.opacity = Math.max(0, Math.min(1, pose.tags * 16 - Math.abs(n - 8.5) * 1.6));
      tmp.copy(t.at); tmp.z += .6; hits[n] = [...project(tmp), (t.w + t.d) / 4 * px];
    }
    if (narrow) return;
    const t = arch.teeth[state.on], x0 = nr.left - mr.left, y0 = nr.top - mr.top;
    tmp.copy(t.at).addScaledVector(t.out, -t.d * .36); tmp.z += .55;
    const [ex, ey] = project(tmp);
    // leave the card on the side that faces the tooth
    let sx, sy;
    if (ey > y0 + 20) { sx = ex > x0 + nr.width / 2 ? x0 + nr.width : x0; sy = Math.min(ey, y0 + nr.height - 30); } else { sx = Math.max(x0 + 34, Math.min(x0 + nr.width - 34, ex)); sy = y0; }
    const k = state.line;
    ll.setAttribute('d', k > .01 ? `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx + (ex - sx) * k).toFixed(1)} ${(sy + (ey - sy) * k).toFixed(1)}` : '');
    lc.setAttribute('cx', ex.toFixed(1)); lc.setAttribute('cy', ey.toFixed(1)); lc.setAttribute('opacity', k > .96 ? 1 : 0);
  }
  s.onFrame((dt) => {
    mx = ease(mx, tx, 5, dt); my = ease(my, ty, 5, dt); spin = ease(spin, spinTo, 7, dt);
    let moving = busy || Math.abs(mx - tx) + Math.abs(my - ty) + Math.abs(spin - spinTo) > .0008;
    arch.pivot.rotation.set(pose.x + my * .16 + scroll * .75, pose.y + mx * .26 + spin, pose.z);
    arch.pivot.scale.setScalar(pose.s); arch.pivot.position.y = pose.dy;
    page.material.opacity = .3 * pose.sh;
    for (let n = 1; n <= 16; n++) {
      const t = arch.teeth[n], want = n === state.hot ? 1 : n === state.on ? .55 : 0;
      if (Math.abs(t.hot - want) > .004) { t.hot = reduced ? want : ease(t.hot, want, 12, dt); moving = true; } else t.hot = want;
      t.u.uHot.value = n === 14 && state.hot !== 14 ? t.hot * .3 : t.hot; t.mesh.position.z = t.z + t.hot * .055;
    }
    arch.teeth[14].u.uInk.value = pose.ink;
    arch.pivot.updateMatrixWorld(true);
    overlay();
    return moving;
  });
  wake = s.invalidate;

  if (!reduced) {
    // the arch faces you like a smile, then tips up as it would in the dentist's mirror
    Object.assign(pose, { x: 1.62, y: -.42, z: .05, s: .84, sh: 0, tags: 0, ink: 0, dy: -.5 });
    state.line = 0;
    gsap.set(note, { autoAlpha: 0, y: 26 });
  } else state.line = 1;
  await s.start();
  if (reduced) return;
  busy = true;
  gsap.timeline({ onComplete: () => { busy = false; }, delay: .1 })
    .to(pose, { x: REST.x, y: 0, z: 0, duration: 1.7, ease: 'power3.inOut' }, 0)
    .to(pose, { s: 1, dy: 0, duration: 1.7, ease: 'power2.inOut' }, 0)
    .to(pose, { sh: 1, duration: .6, ease: 'power1.in' }, 1.0)
    .to(pose, { tags: 1, duration: .6, ease: 'none' }, 1.35)
    .to(pose, { ink: 1, duration: .55, ease: 'power2.inOut' }, 1.75)
    .to(note, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out' }, 1.85)
    .to(state, { line: 1, duration: .4, ease: 'power2.out' }, 2.05);

  const near = (e) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 0, bd = 1e9; for (let n = 1; n <= 16; n++) { const h = hits[n]; if (!h) continue; const d = Math.hypot(x - h[0], y - h[1]); if (d < h[2] * 1.15 && d < bd) { bd = d; best = n; } } return best; };
  let down = null;
  $('.hero').addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !down) { const r = mouth.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - cx; ty = (e.clientY - r.top) / r.height - cy; if (e.target === canvas) hover(near(e)); wake(); }
  });
  $('.hero').addEventListener('pointerleave', () => { tx = ty = 0; hover(0); wake(); });
  canvas.addEventListener('pointerleave', () => { if (!down) hover(0); });
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, s: spinTo, moved: false, id: e.pointerId }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return;
    const d = e.clientX - down.x;
    if (!down.moved && Math.abs(d) > 6) { down.moved = true; canvas.setPointerCapture(down.id); canvas.classList.add('drag'); hover(0); }
    if (down.moved) { spinTo = Math.max(-.95, Math.min(.95, down.s + d / 260)); wake(); }
  });
  const up = (e) => {
    if (!down) return;
    if (!down.moved && e.type === 'pointerup') { const n = near(e); if (n) pick(n); }
    else gsap.delayedCall(1.1, () => { if (!down) { spinTo = 0; wake(); } });
    down = null; canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  ScrollTrigger.create({ trigger: '.hero', start: innerWidth > 1100 ? 'top top' : 'center center', end: 'bottom top', onUpdate: (t) => { scroll = t.progress; wake(); } });
}

async function foot() {
  const c = $('#foot');
  const s = await createStage(c, { fov: 22, exposure: 1.05, environment: 0.4, toneMapping: NeutralToneMapping });
  const arch = buildArch(await s.load(MODEL), { gum: '#6a1a33', gumRough: .38, env: s.scene.environment });
  s.scene.add(arch.pivot);
  const key = new DirectionalLight('#ffe9e4', 2.7); key.position.set(-7, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 26 });
  s.scene.add(key);
  arch.teeth[14].u.uPit.value = 0; // it has been filled by now
  s.onResize((w, h) => { const tall = h / Math.min(w / 8.2, 172); s.camera.position.set(0, 0, tall / 2 / Math.tan(11 * Math.PI / 180)); s.camera.near = 2; s.camera.far = 60; arch.pivot.position.y = tall / 2 - 3.5; });
  let p = reduced ? 1 : 0, q = p;
  s.onFrame((dt) => { q = ease(q, p, 6, dt); arch.pivot.rotation.set(1.25 - q * 1.0, 0, 0); arch.pivot.rotation.y = (1 - q) * .5; return Math.abs(p - q) > .0006; });
  await s.start();
  if (!reduced) ScrollTrigger.create({ trigger: 'footer', start: 'top 75%', end: 'bottom bottom', onUpdate: (t) => { p = t.progress; s.invalidate(); }, onRefresh: (t) => { p = t.progress; s.invalidate(); } });
}

hero().catch((e) => { console.info('3D unavailable', e); canvas.hidden = true; $('#still').hidden = false; nums.hidden = true; ll.parentNode.style.display = 'none'; gsap.set(note, { autoAlpha: 1, y: 0 }); });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); foot().catch(() => {}); } }, { rootMargin: '900px' }).observe($('footer'));
