import { CatmullRomCurve3, Matrix4, NeutralToneMapping, Quaternion, Raycaster, Vector2, Vector3 } from 'three';
import { createStage, reduced, small } from '../stage3d.js';
import { LAST, LOW, PITCH, PENT_PITCH, TOP, baseY, onFloor } from './data.js';
import { SUN, U, makeCity, makeSky, makeTower } from './world.js';
import { createHome, prefetch } from './home.js';
import { makePhotos } from './photo.js';
import { t as tt } from '../lang.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), D2R = Math.PI / 180;
// evening: how far the live room is pulled towards the tones of its rendered picture (colour x gain ^ gamma, measured per room)
const GRADE = {
  terrace: [[1, 1, 1], [1, 1, 1]], any: [[1.00, .87, .82], [.88, .88, .88]],
  'three-living': [[1.02, .87, .78], [.86, .86, .86]],
  'three-kitchen': [[1.08, .94, .83], [.86, .86, .86]],
  'three-main': [[.90, .74, .62], [.86, .86, .86]],
  'one-living': [[.98, .84, .83], [.86, .86, .86]],
  'one-bedroom': [[.95, .77, .66], [.95, .95, .95]],
  'pent-living': [[1.07, 1.00, 1.05], [.86, .86, .86]],
  'pent-kitchen': [[1.09, 1.03, 1.05], [.86, .86, .86]],
  'pent-main': [[.95, .82, .77], [.86, .86, .86]],
  'pent-dining': [[1.10, 1.00, 1.00], [.86, .86, .86]],
  'pent-ensuite': [[.90, .80, .74], [.92, .92, .92]],
}, T3 = new Vector3(), T4 = new Vector3();
export async function start({ S, bus, go, pick, eye, say }) {
  const canvas = document.querySelector('.ex-c'), st = await createStage(canvas, { fov: 30, near: 1, far: 5200, exposure: 1, environment: 0, shadows: false, toneMapping: NeutralToneMapping });
  const { scene, camera, renderer } = st; scene.environment?.dispose(); scene.environment = null; U.uEve.value = S.eve ? 1 : 0;
  const sky = makeSky(renderer), city = makeCity(small), tower = makeTower(); scene.add(sky.dome, ...city.meshes, ...tower.meshes); const photo = makePhotos(scene, renderer, () => st.invalidate(), small); const TU = tower.uniforms;
  let W = 1440, H = 900, home = null, seq = 0; const phone = () => W < 760;

  // ------------------------------------------------------------ camera
  const orbit = { t: new Vector3(0, 80, 0), az: 0.52, pol: 1.5, dist: 250, fov: 30 }, look = { p: new Vector3(), yaw: 0, pitch: 0, fov: 54 }; let mode = 'orbit', fly = null; const aim = { az: 0.52, pol: 1.5, yaw: 0, pitch: 0, dist: 250 }; const shift = { x: 0, y: 0 };
  const M = new Matrix4(), UP = new Vector3(0, 1, 0), q = new Quaternion(), v = new Vector3(), dirOf = (yaw, pitch, o = new Vector3()) => o.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const orbitPos = (o, out = new Vector3()) => out.set(o.t.x + o.dist * Math.sin(o.pol) * Math.sin(o.az), o.t.y + o.dist * Math.cos(o.pol), o.t.z + o.dist * Math.sin(o.pol) * Math.cos(o.az));
  const quatTo = (from, to, out = new Quaternion()) => out.setFromRotationMatrix(M.lookAt(from, to, UP));
  const pose = () => (mode === 'orbit' ? { p: orbitPos(orbit), q: quatTo(orbitPos(orbit), orbit.t), f: orbit.fov } : { p: look.p.clone(), q: quatTo(look.p, v.copy(look.p).add(dirOf(look.yaw, look.pitch))), f: look.fov });
  // a lens keeps its width on wide screens and its height on tall ones
  const fovFor = (f, wide) => { const a = W / H; return a > 1.45 ? f : wide ? clamp((2 * Math.atan(Math.tan((f * D2R) / 2) * Math.pow(1.45 / a, 0.55))) / D2R, f, 78) : f; };
  const towerView = () => ({ t: new Vector3(0, phone() ? 74 : 79, 0), az: aim.taz ?? 1.98, pol: phone() ? 1.5 : 1.52, dist: phone() ? 400 : 304, fov: 32, sx: phone() ? -0.13 : W < 900 ? -0.19 : -0.13, sy: phone() ? -0.085 : W < 900 ? -0.07 : 0.0 });
  function homeView(h) {
    const pent = h.type === 'pent', y = baseY(h.floor), c = pent ? [0, 1] : h.type === 'one' ? [6.3 * h.mx, 4.6 * h.mz] : [6.2 * h.mx, 1.7 * h.mz], R = pent ? 11.4 : h.type === 'one' ? 7.2 : 9.3, a = W / H, fit = phone() ? 1.62 / Math.min(1, a * 1.55) : a < 1.25 ? 1.35 : 1;
    const az = (pent ? 0.5 : h.mx > 0 ? 0.62 : -0.62), fz = h.mz > 0 ? az : Math.PI - az; return { t: new Vector3(c[0], y + 0.6, c[1]), az: fz, pol: 0.78, dist: R * 3.5 * fit, fov: 32, sx: phone() ? 0 : -0.06, sy: phone() ? 0.12 : 0.055 };
  }
  function roomView(h, r) { const p = home.world(r.view.p[0], r.view.p[1], r.view.p[2]), t = home.world(r.view.t[0], r.view.t[1], r.view.t[2]), d = t.sub(p).normalize(); return { p, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y), fov: r.view.f, sx: 0, sy: 0 }; }
  const near = (a, b) => { while (a - b > Math.PI) a -= 2 * Math.PI; while (a - b < -Math.PI) a += 2 * Math.PI; return a; };
  function settle(k, o) { mode = k; if (k === 'orbit') { orbit.t.copy(o.t); Object.assign(orbit, { az: o.az, pol: o.pol, dist: o.dist, fov: o.fov }); Object.assign(aim, { az: o.az, pol: o.pol, dist: o.dist }); } else { look.p.copy(o.p); look.yaw = aim.yaw = o.yaw; look.pitch = aim.pitch = o.pitch; look.fov = o.fov; } shift.x = o.sx; shift.y = o.sy; }
  function flyTo(k, o, via = [], time = 1.6, done) {
    const from = fly ? { p: camera.position.clone(), q: camera.quaternion.clone(), f: fly.fNow ?? pose().f } : pose(), end = k === 'orbit' ? { p: orbitPos(o), q: quatTo(orbitPos(o), o.t) } : { p: o.p.clone(), q: quatTo(o.p, v.copy(o.p).add(dirOf(o.yaw, o.pitch))) };
    if (reduced) { fly = null; settle(k, o); done?.(); st.invalidate(); return; }
    const pts = [from.p, ...via, end.p], curve = new CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 160;
    fly = { t: 0, time, from, end, f1: o.fov, s0: { ...shift }, k, o, curve, straight: pts.length < 3, done, roll: k === 'look' && mode === 'look', fNow: from.f }; st.invalidate();
  }
  // orbit to orbit: swing around the building instead of cutting through it
  function swing(o, time, done) {
    const p = pose().p, t0 = mode === 'orbit' && !fly ? orbit.t.clone() : new Vector3(0, o.t.y, 0), d = p.clone().sub(t0), dist = d.length(), pol = Math.acos(clamp(d.y / dist, -1, 1)), az = near(Math.atan2(d.x, d.z), o.az); if (reduced) { fly = null; settle('orbit', o); done?.(); st.invalidate(); return; }
    fly = { t: 0, time, orb: { t0, az, pol, dist }, from: { q: camera.quaternion.clone(), f: fly?.fNow ?? pose().f }, f1: o.fov, s0: { ...shift }, k: 'orbit', o, done, blend: mode !== 'orbit' || !!fly }; st.invalidate();
  }
  const tmp = { t: new Vector3(), az: 0, pol: 0, dist: 0 };
  function place(dt) {
    let moving = false, f, sx = shift.x, sy = shift.y;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.time); const e = ease(fly.t), o = fly.o; f = fly.fNow = fly.from.f + (fly.f1 - fly.from.f) * e; sx = fly.s0.x + (o.sx - fly.s0.x) * e; sy = fly.s0.y + (o.sy - fly.s0.y) * e; shift.x = sx; shift.y = sy;
      if (fly.orb) { const b = fly.orb; tmp.t.lerpVectors(b.t0, o.t, e); tmp.az = b.az + (o.az - b.az) * e; tmp.pol = b.pol + (o.pol - b.pol) * e; tmp.dist = Math.exp(Math.log(b.dist) + (Math.log(o.dist) - Math.log(b.dist)) * e); orbitPos(tmp, camera.position); quatTo(camera.position, tmp.t, camera.quaternion); if (fly.blend) camera.quaternion.slerpQuaternions(fly.from.q, q.copy(camera.quaternion), Math.min(1, e * 1.6)); }
      else { fly.curve.getPointAt(e, camera.position); let k = e; if (fly.roll && !fly.straight) { /* walking: look where we go in the middle of a longer walk */ fly.curve.getTangentAt(clamp(e, 0.01, 0.99), v); v.y = 0; v.normalize(); quatTo(camera.position, v.add(camera.position), q); const mid = Math.pow(Math.sin(Math.PI * e), 0.8) * clamp((fly.curve.getLength() - 3) / 6, 0, 0.75); camera.quaternion.slerpQuaternions(fly.from.q, fly.end.q, k).slerp(q, mid); } else camera.quaternion.slerpQuaternions(fly.from.q, fly.end.q, k); }
      moving = true; if (fly.t >= 1) { const d = fly.done; settle(fly.k, o); fly = null; d?.(); }
    } else {
      const k = 1 - Math.exp(-dt * 11);
      if (mode === 'orbit') { for (const n of ['az', 'pol', 'dist']) { const d = aim[n] - orbit[n]; if (Math.abs(d) > 1e-4) { orbit[n] += d * k; moving = true; } } } else for (const n of ['yaw', 'pitch']) { const d = aim[n] - look[n]; if (Math.abs(d) > 1e-4) { look[n] += d * k; moving = true; } }
      const p = pose(); camera.position.copy(p.p); camera.quaternion.copy(p.q); f = p.f;
    }
    const inside = (mode === 'look' && (!fly || fly.k === 'look')) || (fly && fly.k === 'look' && fly.t > 0.35) || (fly && mode === 'look' && fly.t < 0.4), wide = inside; camera.near = inside ? 0.05 : clamp(camera.position.distanceTo(home?.group.visible ? home.group.position : orbit.t) * 0.03, 0.15, 4);
    camera.fov = fovFor(f, wide); camera.setViewOffset(W, H, sx * W, sy * H, W, H); return moving;
  }

  // ------------------------------------------------------------ the home builds itself
  const grow = { on: false, t: 0, speed: 1, walls: false, furn: false, full: false, lift: 0 }; let eve = S.eve ? 1 : 0, gain = S.state === 'room' ? 1 : 0, focus = 0, lastProbe = '', ride = null;
  async function open(h) {
    const my = ++seq, fast = home && home.home.type === h.type; home?.dispose(); home = null; say(tt('Drawing the plan', 'Po vizatohet plani')); const n = await createHome(h, renderer, small, st.invalidate); if (my !== seq) return n.dispose(); n.camera = camera; home = n; const y = baseY(h.floor); n.group.position.y = n.slab.position.y = y; scene.add(n.slab, n.group);
    TU.uCut.value = h.floor; Object.assign(grow, { on: true, t: 0, speed: fast ? 1.7 : 1, walls: false, furn: false, full: false, wt: 0, ft: 0, lt: 0 }); lastProbe = ''; st.invalidate();
    try { await n.walls(S.eve); if (my !== seq) return; grow.walls = true; st.invalidate(); await n.furnish(); if (my !== seq) return; grow.furn = true; st.invalidate(); await n.light(S.eve); if (my !== seq) return; grow.full = true; st.invalidate(); if (S.room) probe(); } catch (e) { console.warn(e); say(tt('The furniture did not arrive. Check your connection and choose the floor again.', 'Mobiliet nuk mbërritën. Kontrolloni lidhjen dhe zgjidheni katin sërish.')); }
  }
  function close() { seq++; grow.on = false; say(''); }
  function probe() { const r = home?.plan.rooms.find((x) => x.id === S.room); if (!r || !grow.furn || lastProbe === S.room + eve.toFixed(1)) return; lastProbe = S.room + eve.toFixed(1); home.reflect(scene, r); }
  function build(dt) {
    let moving = false; const lift = S.state === 'tower' ? 0 : 1, sp = dt * (reduced ? 1e3 : 1);
    if (grow.lift !== lift) { grow.lift = clamp(grow.lift + Math.sign(lift - grow.lift) * sp / 1.15, 0, 1); moving = true; } TU.uLift.value = ease(grow.lift); TU.uOpen.value = clamp(grow.lift * 1.6 - 0.45, 0, 1);
    if (!home) return moving; home.group.visible = home.slab.visible = grow.lift > 0.3; if (!lift && grow.lift === 0) { home.dispose(); home = null; TU.uCut.value = -1; return moving; }
    if (grow.on) {
      const s = sp * grow.speed; grow.t += s; const u = home.u, L = home.lines; L.uDraw.value = clamp((grow.t - 0.5) / 1.3, 0, 1);
      if (grow.walls && L.uDraw.value > 0.8) grow.wt = Math.min(1, grow.wt + s / 1.3); if (grow.furn && grow.wt > 0.72) grow.ft = Math.min(1, grow.ft + s / 2.6); if (grow.ft > 0.8) grow.lt = Math.min(1, grow.lt + s / 1.7);
      u.uWall.value = grow.wt; u.uRise.value = grow.ft; u.uLit.value = grow.lt; u.uFloor.value = clamp(grow.ft * 1.5 - 0.1, 0, 1); L.uFade.value = 1 - clamp(grow.ft * 1.5 - 0.3, 0, 1);
      say(grow.lt >= 1 && grow.full ? '' : grow.ft > 0.8 ? tt('Letting the light in', 'Po hyn drita') : grow.ft > 0 ? tt('Furnishing: ', 'Po mobilohet: ') + home.plan.rooms[Math.min(home.plan.rooms.length - 1, Math.floor((grow.ft / 0.86) * home.plan.rooms.length))].label.toLowerCase() : grow.wt > 0 ? tt('Raising the walls', 'Po ngrihen muret') : tt('Drawing the plan', 'Po vizatohet plani'));
      if (grow.lt >= 1) { if (grow.full) { grow.on = false; if (S.room) probe(); } } if (grow.t < 2.4 || (grow.walls && grow.wt < 1) || (grow.furn && (grow.ft < 1 || grow.lt < 1))) moving = true;
    }
    return moving;
  }
  function moods(dt) {
    let moving = false; const go1 = (v, t, s) => { if (Math.abs(v - t) < 0.002) return t; moving = true; return reduced ? t : v + clamp(t - v, -dt * s, dt * s); };
    const e = home?.u.uWall.value && !home.ready(S.eve) ? eve : go1(eve, S.eve ? 1 : 0, 0.8); if (e !== eve) { eve = e; U.uEve.value = eve; sky.update(); home?.setEve(eve); if (eve === (S.eve ? 1 : 0)) { lastProbe = ''; if (S.room) probe(); } }
    focus = go1(focus, S.state === 'home' ? 1 : 0, 0.9); U.uFocus.value = ease(focus); gain = go1(gain, S.state === 'room' ? 1 : 0, 0.8); renderer.toneMappingExposure = 1; const du = ease(gain) * eve; if (du !== U.uDusk.value) { U.uDusk.value = du; if (gain === 1 && eve === 1 && S.room) { lastProbe = ''; probe(); } } if (home && S.room) { const [A, G] = GRADE[`${home.home.type}-${S.room}`] || GRADE[S.room] || GRADE.any, q = !du || reduced ? 1 : Math.min(1, dt * 3), a = home.u.uGradeA.value, g = home.u.uGradeG.value; T3.set(...A); if (T3.distanceTo(a) > 0.004) { a.lerp(T3, q); g.lerp(T4.set(...G), q); moving = true; } }
    if (home) { home.u.uGain.value = (1.2 + 0.1 * eve) * (1 - gain) + (1.15 + 0.25 * eve) * gain; U.uFocusY.value = home.group.position.y; } return moving;
  }
  // next floor of the same plan: the whole home rides up or down with you
  function rideTo(h) { const y0 = home.group.position.y, y1 = baseY(h.floor), my = ++seq, hv = S.state === 'room' ? null : homeView(h); home.home = h; home.dress(h); ride = { t: 0, y0, y1, f0: TU.uCut.value, f1: h.floor, time: reduced ? 0.001 : clamp(0.9 + Math.abs(y1 - y0) / 40, 0.9, 1.6), my }; if (fly) { settle(fly.k, fly.o); fly = null; } st.invalidate(); }
  function riding(dt) { if (!ride) return false; const y = home.group.position.y; ride.t = Math.min(1, ride.t + dt / ride.time); const e = ease(ride.t), n = ride.y0 + (ride.y1 - ride.y0) * e; home.group.position.y = home.slab.position.y = n; TU.uCut.value = S.state === 'room' && e < 1 ? Math.min(ride.f0, ride.f1) : ride.f0 + (ride.f1 - ride.f0) * e; if (mode === 'orbit') orbit.t.y += n - y; else look.p.y += n - y; if (home.u.uProbeOn.value) for (const k of ['uBox0', 'uBox1', 'uProbeAt']) home.u[k].value.y += n - y; if (ride.t >= 1) { ride = null; TU.uCut.value = S.floor; if (S.room) { lastProbe = ''; probe(); } } return true; }

  // ------------------------------------------------------------ following the address
  const walk = (a, b) => { const P = home.plan.paths, k = P[`${a}>${b}`] || P[`${b}>${a}`]; if (!k) return []; const l = P[`${a}>${b}`] ? k : [...k].reverse(); return l.map(([x, y]) => home.world(x, y, 1.5)); };
  bus.on((k, was) => {
    if (k === 'hover') { tower.setHot(S.floor); prefetchSoon(); st.invalidate(); return; }
    if (k === 'light') { photo.want(S); const n = home; n?.light(S.eve, false).then(() => { st.invalidate(); return n.light(S.eve); }).catch(() => {}); st.invalidate(); return; }
    if (k === 'turn') { aim.yaw += was * 0.45; st.invalidate(); return; }
    if (k !== 'route') return; photo.want(S); if (S.state === 'tower') photo.drop(); const h = S.home, room = () => home.plan.rooms.find((r) => r.id === S.room); canvas.classList.remove('hit'); hintFor();
    if (S.state === 'tower') { if (home) { close(); } tower.setHot(S.floor); const o = towerView(); if (was.state !== 'tower' || fly) swing(o, 1.7); else st.invalidate(); return; }
    tower.setHot(-1); const same = home && home.home === h, sibling = home && !same && home.home.type === h.type && home.home.mx === h.mx && home.home.mz === h.mz && grow.lift > 0.9;
    if (sibling && was.room === S.room) { rideTo(h); return; }
    const opened = same ? null : open(h);
    if (S.state === 'home') { const o = homeView(h); if (same && was.state === 'room') { const up = home.world(...room0(was.room), home.plan.H + 2.4); probeOff(); flyTo('orbit', o, [up], 1.6); } else swing(o, was.state === 'tower' ? 1.8 : 1.3); return; }
    const enter = () => { if (!home || home.home !== S.home || !S.room) return; const r = room(), o = roomView(h, r); if (same && was.room && was.room !== S.room && mode === 'look') { probe(); const w = walk(was.room, S.room), L = w.length ? new CatmullRomCurve3([look.p, ...w, o.p]).getLength() : 3; flyTo('look', o, w, clamp(1.1 + L * 0.075, 1.2, 1.9)); } else if (reduced || !same) { settle(reduced ? 'look' : mode, reduced ? o : mode === 'orbit' ? { ...orbit, t: orbit.t.clone(), sx: shift.x, sy: shift.y } : o); if (!reduced) flyTo('look', o, mode === 'orbit' ? [o.p.clone().setY(o.p.y + home.plan.H + 3)] : [], 1.8); probe(); st.invalidate(); } else { probe(); flyTo('look', o, [o.p.clone().add(new Vector3(0, home.plan.H + 2.2, 0)).lerp(camera.position, 0.06)], 1.8); } };
    if (same) enter(); else { const w = setInterval(() => { if (home && home.home === S.home) { clearInterval(w); enter(); } else if (S.home !== h) clearInterval(w); }, 40); }
  });
  const room0 = (id) => { const r = home.plan.rooms.find((x) => x.id === id) || home.plan.rooms[0]; return [r.view.p[0], r.view.p[1]]; };
  function probeOff() { if (home) { home.u.uProbeOn.value = 0; lastProbe = ''; } }
  let pf = 0; const prefetchSoon = () => { clearTimeout(pf); pf = setTimeout(() => prefetch(S.home.type, S.eve), 350); };
  const hint = document.querySelector('[data-hint]'); const hintFor = () => { hint.textContent = S.state === 'tower' ? tt('Drag to turn the tower', 'Tërhiqeni për ta rrotulluar kullën') : S.state === 'home' ? tt('Drag to turn, choose a room to step in', 'Tërhiqeni për ta rrotulluar, zgjidhni një dhomë për të hyrë') : tt('Drag to look around', 'Tërhiqni për të parë përreth'); hint.classList.add('on'); clearTimeout(hintFor.t); hintFor.t = setTimeout(() => hint.classList.remove('on'), 6000); };

  // ------------------------------------------------------------ pointer
  const ray = new Raycaster(), ndc = new Vector2(); let drag = null;
  const cast = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray; };
  function hitTower(e) { const { origin: o, direction: d } = cast(e), b = [12.6, 9.4]; let t0 = 0, t1 = 1e9; for (const [p, q2, s] of [[o.x, d.x, b[0]], [o.z, d.z, b[1]]]) { const a = (-s - p) / q2, c = (s - p) / q2; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 >= t1) return null; const y = o.y + d.y * t0; let n = -1; for (let i = LOW; i <= LAST; i++) if (y >= baseY(i) - 0.4 && y < baseY(i) - 0.4 + (i >= TOP ? PENT_PITCH : PITCH)) n = i; if (n < 0) return null; const x = o.x + d.x * t0, z = o.z + d.z * t0, l = onFloor(n); return l.find((h) => l.length === 1 || (h.mx > 0 === x > 0 && (l.length === 2 || h.mz > 0 === z > 0))); }
  function hitRoom(e) { if (!home) return null; const { origin: o, direction: d } = cast(e), t = (home.group.position.y + 0.4 - o.y) / d.y; if (t < 0) return null; const x = (o.x + d.x * t) * S.home.mx, y = (o.z + d.z * t) * S.home.mz; const zs = home.plan.rooms, in_ = (b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]; return zs.filter((r) => r.id !== 'terrace' && in_(r.box)).sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]))[0] || zs.find((r) => r.id === 'terrace' && in_(r.box)); }
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId, touch: e.pointerType !== 'mouse' }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return; drag.moved = true; canvas.classList.add('drag'); if (fly && fly.t < 0.9) { if (fly.t < 0.2) return; } if (fly) return; const k = (mode === 'look' ? look.fov * D2R : 3.4) / H; if (mode === 'orbit') { aim.az -= dx * k * (S.state === 'tower' ? 1 : 0.8); aim.pol = clamp(aim.pol - (drag.touch ? 0 : dy * k * 0.6), S.state === 'tower' ? 1.05 : 0.3, S.state === 'tower' ? 1.56 : 1.18); if (S.state === 'tower') aim.taz = aim.az; } else { aim.yaw += dx * k * 1.15; aim.pitch = clamp(aim.pitch + (drag.touch ? 0 : dy * k), -0.75, 0.6); } st.invalidate(); return; }
    if (e.pointerType !== 'mouse' || fly) return; if (S.state === 'tower') { const h = hitTower(e); canvas.classList.toggle('hit', !!h); if (h && h !== S.home) pick(h); } else if (S.state === 'home') { const r = hitRoom(e); canvas.classList.toggle('hit', !!r); document.querySelectorAll('.plan .r').forEach((p) => p.classList.toggle('on', p.dataset.r === r?.id)); }
  });
  const up = (e) => { if (!drag) return; const d = drag; drag = null; canvas.classList.remove('drag'); if (d.moved || e.type === 'pointercancel') return; if (S.state === 'tower') { const h = hitTower(e); if (h) { if (d.touch) pick(h); else go(h.id); } } else if (S.state === 'home') { const r = hitRoom(e); if (r) go(`${S.home.id}/${r.id}`); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); if (mode === 'orbit') { const b = S.state === 'tower' ? towerView().dist : homeView(S.home).dist; aim.dist = clamp(aim.dist * Math.exp(e.deltaY * 0.004), b * 0.45, b * 1.2); st.invalidate(); } }, { passive: false });

  // ------------------------------------------------------------ frame
  st.onResize((w, h) => { W = w; H = h; if (!fly) { if (S.state === 'tower') settle('orbit', towerView()); else if (S.state === 'home' && home) settle('orbit', homeView(S.home)); } place(0); });
  st.onFrame((dt) => { const a = riding(dt), b = build(dt), c = moods(dt), d = tower.step(reduced ? 1 : dt), e = place(dt), rm = S.state === 'room' && home?.plan.rooms.find((x) => x.id === S.room), f = photo.step(dt, S, !!rm && mode === 'look' && !fly && !ride && grow.lt >= 1 && Math.abs(eve - (S.eve ? 1 : 0)) < 0.02, camera.position, rm ? roomView(S.home, rm).yaw : 0, reduced); if (mode === 'look' && !fly) photo.limit(aim, camera.fov, W / H); if (home) { camera.getWorldDirection(v); eye(camera.position.x * S.home.mx, camera.position.z * S.home.mz, v.x * S.home.mx, v.z * S.home.mz, S.state === 'room' && mode === 'look'); } return a || b || c || d || e || f; });
  tower.setHot(S.state === 'tower' ? S.floor : -1); settle('orbit', towerView()); if (S.state !== 'tower') { S.state === 'home' && settle('orbit', homeView(S.home)); bus.emit('route', { state: 'tower', room: null }); }
  await st.start(); canvas.classList.add('on'); hintFor(); window.__q = { get tris() { return renderer.info.render.triangles; }, get calls() { return renderer.info.render.calls; }, city: city.tris, tower: tower.tris, S, st, U, get home() { return home; }, photo, get idle() { return !fly && !grow.on && !ride; } };
}
