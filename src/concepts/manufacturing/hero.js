// The gearhead on the page: opens along its shaft, runs at its true ratio, and carries its own part numbers.
import { DirectionalLight, Group, Mesh, MathUtils, PlaneGeometry, ShadowMaterial, MeshBasicMaterial, CanvasTexture, Vector3, SRGBColorSpace } from 'three';
import gsap from 'gsap';
import { createStage, reduced } from '../stage3d.js';
import { finishes, studio } from './metal.js';
import * as P from './parts.js';
import { DIST, makePhoto } from './photo.js';
import { t as tt } from '../lang.js';

const { clamp, lerp, degToRad } = MathUtils;
const ease = (x) => x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
// id order matches the parts list. dz: how far it travels, at: when it starts, [z, x, y]: where the number points, [dx, dy]: where it sits.
const SPEC = [
  { dz: -1030, at: 0.10, p: [14, 20, 116], o: [4, -54] },
  { dz: -906, at: 0.18, p: [30, 0, 103], o: [10, -56] },
  { dz: -604, at: 0.22, p: [-8, 0, -20], o: [36, 66] },
  { dz: -400, at: 0.26, p: [55, -60, -70], o: [22, 62] },
  { dz: -273, at: 0.24, p: [88, 0, 88], o: [-14, -54] },
  { dz: 0, at: 0.2, p: [54, 0, 127], o: [-16, -52] },
  { dz: 75, at: 0.16, p: [124, 0, -71], o: [14, 66] },
  { dz: 238, at: 0.1, p: [128, 0, -90], o: [20, 66] },
  { dz: -1198, at: 0, p: [-6, -80, 88], o: [-18, -50] },
];
const RED = [1, 6, 8], MID = -390, AXIS = degToRad(130);

export default async function hero() {
  const canvas = document.getElementById('hero'), svg = document.getElementById('ball'), box = canvas.parentElement, btn = document.getElementById('run');
  const s = await createStage(canvas, { fov: 7, near: 20, far: 200, exposure: 0.92, environment: 1 });
  const setRatio = s.renderer.setPixelRatio.bind(s.renderer), most = reduced ? 2 : Math.max(devicePixelRatio, 1) * 1.2; s.renderer.setPixelRatio = (r) => setRatio(Math.min(r, most));  // it never stops turning, so spend less on oversampling
  studio(s.renderer, s.scene);
  const m = finishes(), asm = new Group(); asm.scale.setScalar(0.01); s.scene.add(asm);

  const screws = new Group(); P.kin.BOLT.forEach(([x, y]) => { const b = P.screw(m); b.position.set(x, y, 12); screws.add(b); });
  const planets = new Group(), angles = [0, 1, 2].map((i) => P.kin.Q + i * Math.PI * 2 / 3);
  angles.forEach((a) => planets.add(P.planet(m, a)));
  const parts = [P.cover(m), P.oring(m), P.sun(m), planets, P.carrier(m), P.ring(m), P.bearing(m), P.housing(m), screws];
  parts[1].position.z = 30;
  const home = parts.map((p) => p.position.z); parts.forEach((p) => asm.add(p));

  const key = new DirectionalLight('#fff6e8', 2.6); key.castShadow = true;
  key.position.set(-6, 15, 7); key.shadow.mapSize.set(4096, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.022; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 5, bottom: -5, near: 2, far: 34 }); s.scene.add(key, key.target);
  key.shadow.camera.up.set(0, 0, 1);

  // The bench: a soft pool of shade under each part, plus the key light's own shadow.
  const FLOOR = -1.31, floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ color: '#0c2b22', opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; s.scene.add(floor);
  const soft = document.createElement('canvas'); soft.width = soft.height = 128; const g = soft.getContext('2d'), im = g.createImageData(128, 128), er = (x) => 1 / (1 + Math.exp(-x * 9));
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = Math.abs(x / 63.5 - 1), v = Math.abs(y / 63.5 - 1); im.data[(y * 128 + x) * 4 + 3] = 255 * er(0.56 - u) * er(0.56 - v); }
  g.putImageData(im, 0, 0); const tex = new CanvasTexture(soft); tex.colorSpace = SRGBColorSpace;
  const pools = [[8, 118, 60, .5], [30, 105, 14, .22], [-22, 28, 200, .26], [53, 98, 46, .3], [130, 80, 150, .34], [53, 127, 50, .5], [123, 71, 34, .32], [118, 112, 100, .5], [40, 95, 95, .12]].map(([z, r, len, o]) => {
    const q = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: tex, transparent: true, opacity: o, color: '#0d2c23', depthWrite: false }));
    q.rotation.x = -Math.PI / 2; q.position.set(0, FLOOR * 100 + 0.4, z); q.scale.set(r * 3.1, len * 1.25 + 70, 1); q.userData.z = z; asm.add(q); return q;
  });

  // at rest a photograph; the shaft gear comes home to the same tooth every time (four turns, one of the carrier)
  const CYCLE = Math.PI * 8, photo = makePhoto({ scene: s.scene, renderer: s.renderer, invalidate: () => s.invalidate(), dense: Math.min(innerWidth, 1440) * devicePixelRatio > 1100 }); let land = null, view = 'w', at = [0, 0, 100], idle = 0;

  // numbers
  const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
  const tags = SPEC.map((_, i) => { const red = RED.includes(i), c = red ? '#d4351c' : '#15302a', G = el('g', {}, svg);
    const line = el('path', { stroke: c, 'stroke-width': 1.4 }, G), dot = el('circle', { r: 3, fill: c }, G), b = el('g', {}, G), k = el('g', {}, b);
    el('circle', { r: 15, fill: red ? c : '#bccbc0', stroke: c, 'stroke-width': 1.6 }, k); el('text', { y: 5.3, fill: red ? '#fff' : c }, k).textContent = i + 1; return { G, line, dot, b, k }; });

  const st = { t: reduced ? 1 : 0, open: 1, spin: reduced ? 0 : -9, speed: 0, yaw: 0, tilt: 0, vy: 0, scroll: 0, intro: !reduced, drag: false, side: 0, free: 0 };
  const lift = SPEC.map(() => 0); let hot = -1, W = 1, H = 1, wide = true, fit = 1, mid = [0, 0], tight = 1.7, rest = [0, 0], az = 40, elev = 35.5, dirty = true;
  const slot = box.querySelector('.gap'), seat = () => box.style.setProperty('--c', slot.offsetTop + 'px'); seat(); new ResizeObserver(seat).observe(box);
  const v = new Vector3(), tgt = new Vector3();

  s.onResize((w, h) => {
    W = w; H = h; wide = w > 1180; svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    view = wide ? 'w' : w < 700 ? 't' : 'm';
    s.scene.environmentRotation.set(view === 't' ? .12 : 0, view === 't' ? .42 : 0, 0); s.scene.environmentIntensity = view === 't' ? 1.12 : 1; // phones look from further round: the softboxes follow
    if (wide) { const k = Math.min(1, w / 1440); az = 40; elev = 35.5; fit = 0.9 * k; mid = [w / 2 - 24 * k, 452 - (1 - k) * 60]; tight = 1.36; rest = [w / 2 + 274 * k, 268]; }
    else { const tall = w < 700; az = tall ? 70 : 47; elev = tall ? 40 : 36; const a = degToRad(az), e = degToRad(elev), L = 1640; fit = Math.min(w * 0.97 / (L * Math.cos(a) + 215), h * 0.97 / (L * Math.sin(a) * Math.sin(e) + 235)); mid = [w / 2, h / 2]; tight = Math.min(w / 400, h / 380) * 0.92 / fit; rest = [w / 2, h / 2]; }
  });

  const place = () => {
    const T = st.t, z0 = ease(clamp(T / 0.72, 0, 1));
    parts.forEach((p, i) => {
      const e = ease(clamp((T - SPEC[i].at) / 0.68, 0, 1)); p.position.z = home[i] + SPEC[i].dz * e;
      const l = lift[i] * e; p.position.y = l * 16;
      pools[i].position.z = pools[i].userData.z + SPEC[i].dz * e; pools[i].material.opacity = pools[i].userData.o ??= pools[i].material.opacity; pools[i].material.opacity *= i == 2 || i == 3 || i == 4 || i == 1 || i == 6 ? e : 1;
    });
    const th = st.spin, c = th / 4;
    parts[2].rotation.z = th; parts[4].rotation.z = c;
    planets.children.forEach((p, i) => { const a = angles[i] + c; p.position.set(Math.cos(a) * P.kin.ORBIT, Math.sin(a) * P.kin.ORBIT, 0); p.rotation.z = -th / 2; });
    parts[6].getObjectByName('inner').rotation.z = c; parts[6].getObjectByName('cage').rotation.z = c * 0.42;
    screws.children.forEach((b) => { b.rotation.z = (screws.position.z - home[8]) * 0.035; });
    asm.rotation.y = AXIS + degToRad(40 - az) * -1 + st.yaw;
    const sd = wide ? st.side : 0, k = fit * lerp(tight * lerp(1, 0.86, sd), 1, z0), cz = lerp(58, MID, z0), cx = lerp(lerp(rest[0], W / 2 - 440 * Math.min(1, W / 1440), sd), mid[0], z0), cy = lerp(lerp(rest[1], 632, sd), mid[1], z0), e = degToRad(elev) + st.tilt;
    asm.updateMatrixWorld(true); tgt.set(0, 0, cz).applyMatrix4(asm.matrixWorld);
    const dist = DIST; s.camera.fov = 2 * Math.atan(H / (k * 100) / 2 / dist) * 180 / Math.PI; at = [cx, cy, k * 100];   // the lens of the photograph at every size
    s.camera.position.set(tgt.x, tgt.y + Math.sin(e) * dist, tgt.z + Math.cos(e) * dist); s.camera.near = dist * 0.5; s.camera.far = dist * 2.2; s.camera.lookAt(tgt);
    s.camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); s.camera.updateMatrixWorld();
    // key light keeps its shadow map wrapped around whatever length the assembly has now
    key.target.position.copy(tgt); key.position.copy(tgt).add(v.set(-5, 15, 6.5)); key.target.updateMatrixWorld();
    const half = lerp(2.6, 9.4, z0), cam = key.shadow.camera; cam.left = -half; cam.right = half; cam.top = lerp(2.6, 6.6, z0); cam.bottom = -cam.top; cam.updateProjectionMatrix();
    svg.classList.toggle('on', T > 0.93);
    if (T > 0.8) SPEC.forEach((q, i) => {
      const P0 = parts[i]; let ax = q.p[1], ay = q.p[2]; if (i == 8 && !wide) { ax = -80; ay = -80; } if (i == 3) { let sw = 0; ax = ay = 0; for (const p of planets.children) { const wt = Math.exp(-(p.position.y - 0.35 * p.position.x) * 0.16); ax += p.position.x * wt; ay += (p.position.y - 24) * wt; sw += wt; } ax /= sw; ay /= sw; }
      v.set(ax, ay + P0.position.y, q.p[0] + P0.position.z - home[i] ).applyMatrix4(asm.matrixWorld).project(s.camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, r = wide ? 1 : 0.62, d = !wide && i == 8 ? [44, 34] : q.o, X = x + d[0] * r, Y = y + d[1] * r, L = Math.hypot(...d);
      const t = tags[i]; t.line.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${(X - d[0] / L * 14).toFixed(1)} ${(Y - d[1] / L * 14).toFixed(1)}`); t.dot.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); t.b.setAttribute('transform', `translate(${X.toFixed(1)} ${Y.toFixed(1)}) scale(${((wide ? 1 : 0.86) * (1 + lift[i] * 0.3)).toFixed(3)})`);
    });
  };

  let aim = 1;
  s.onFrame((dt) => {
    aim = st.free ? 1 : st.open * (1 - ease(clamp((st.scroll - 0.06) / 0.36, 0, 1)));
    const say = aim > 0.5 ? tt('Put it together', 'Montojeni') : tt('Take it apart', 'Çmontojeni'); if (btn.textContent != say) btn.textContent = say;
    if (!st.intro) { const to = st.open; st.side = st.t > 0.98 ? to : st.side + (to - st.side) * Math.min(1, dt * 5); const d = aim - st.t; st.t = Math.abs(d) < 0.0004 ? aim : st.t + clamp(d * 4.5, -1.25, 1.25) * dt; }
    if (reduced) st.t = st.open;
    else if (aim > 0.9) { // apart: the gears run out and stop
      land ??= Math.ceil((st.spin + 4) / CYCLE) * CYCLE; const left = land - st.spin, w = clamp(left * 1.9, 0.25, 13); st.speed += (w - st.speed) * Math.min(1, dt * 7); st.spin = Math.min(land, st.spin + st.speed * dt); if (st.spin === land) st.speed = 0;
    } else { land = null; const w = st.t < 0.06 && !st.open ? 5.5 : 0.55; st.speed += (w - st.speed) * Math.min(1, dt * 1.6); st.spin += st.speed * dt; }
    if (!st.drag) { st.yaw += st.vy * dt; st.vy *= Math.exp(-dt * 2.4); idle += dt; const back = st.t > 0.1 ? 2.2 : idle > 1.4 ? 1.8 * Math.min(1, idle - 1.4) : 0, home = st.t > 0.1 ? 0 : Math.round(st.yaw / Math.PI / 2) * Math.PI * 2; // left alone, it turns back
      st.yaw = home + (st.yaw - home) * Math.exp(-dt * back); st.tilt *= Math.exp(-dt * back); if (back && Math.abs(st.yaw - home) + Math.abs(st.tilt) < 0.0012) { st.yaw = st.tilt = st.vy = 0; } } else idle = 0;
    lift.forEach((l, i) => { const to = i == hot ? 1 : 0; lift[i] = reduced || Math.abs(to - l) < 0.002 ? to : l + (to - l) * Math.min(1, dt * 9); });
    const still = !st.drag && !st.yaw && !st.tilt && hot < 0 && lift.every((l) => !l), open = st.t === 1 && (reduced || st.spin === land), n = still && !st.intro ? (open ? 'open-' + view : st.t === 0 ? 'closed-' + view : '') : '';
    place(); const fading = photo.step(dt, n, ...at, W, H, reduced), solid = open && photo.op === 1; asm.visible = floor.visible = !solid;
    return fading || (!reduced && !(open && still && aim === 1 && (solid || !n)));
  });

  const kick = () => s.invalidate();
  addEventListener('scroll', () => { if (reduced) return; photo.load('closed-' + view); const r = canvas.getBoundingClientRect(); st.scroll = clamp((44 - r.top) / r.height, 0, 1); if (st.free && Math.abs(scrollY - st.free) > 90) st.free = 0; if (st.intro && st.scroll > 0.04) { gsap.killTweensOf(st); st.intro = false; } kick(); }, { passive: true });
  for (const n of ['pointerenter', 'focus']) btn.addEventListener(n, () => photo.load('closed-' + view));
  btn.addEventListener('click', () => { st.open = aim > 0.5 ? 0 : 1; st.free = st.open && Math.max(scrollY, 1); st.intro = false; gsap.killTweensOf(st); kick(); });
  let px = 0, py = 0;
  canvas.addEventListener('pointerdown', (e) => { st.drag = true; px = e.clientX; py = e.clientY; st.vy = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!st.drag) return; const dx = (e.clientX - px) * 0.006, lim = st.t > 0.1 ? 0.32 : 1e3; st.yaw = clamp(st.yaw + dx, -lim, lim); if (e.pointerType != 'touch') st.tilt = clamp(st.tilt + (e.clientY - py) * 0.003, -0.35, 0.4); st.vy = dx * 26; px = e.clientX; py = e.clientY; kick(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { st.drag = false; kick(); });
  document.querySelectorAll('#pl tr').forEach((r) => { const i = +r.dataset.part, on = () => { hot = i; r.classList.add('hot'); kick(); }, off = () => { if (hot == i) hot = -1; r.classList.remove('hot'); kick(); };
    r.addEventListener('pointerenter', on); r.addEventListener('pointerleave', off); });

  let tris = 0; asm.traverse((o) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1); }); canvas.dataset.tris = tris;
  await s.start(); photo.load('open-' + view);
  if (!reduced) {
    gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.45 });
    st.speed = 5; gsap.to(st, { t: 1, duration: 2.3, delay: 0.35, ease: 'none', onComplete: () => { st.intro = false; } });
  }
}
