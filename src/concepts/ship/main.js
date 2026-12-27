import { gsap } from 'gsap';
import { DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { createStage, reduced, small } from '../stage3d.js';
import { DECKS, ORDER, PLOTS } from './data.js';
import { makeDome, makeMirror, makeSea, makeSky, mixSky, PLACES, u as env } from './sky.js';
import { clear, glow, lightTexture, makeUniforms, pool, surface, windows } from './surface.js';
import { PLANS } from './plans.js';
import { makePhotos } from './photo.js';
import { focal, isTall, makeStill } from './still.js';
import './page.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hero = $('.ship'), stageEl = $('.stage'), canvas = $('.stage canvas'), card = $('.card'), tagBox = $('.tags'), hint = $('.hint'), live = $('.live'), here = $('.p-here');
const still = makeStill(stageEl, reduced);
const V = (a) => new Vector3(...a), D2R = Math.PI / 180, lerp = MathUtils.lerp;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const phone = () => innerWidth < 760;

/* ---------- state in the address: #deck-6/salon@fjord */
function read() {
  const [path, place] = location.hash.slice(1).split('@'); const m = path.match(/^deck-(\d)(?:\/([a-z]+))?$/); const s = { mode: 'ship', deck: 0, room: '', plot: '', place: PLACES[place] ? place : '' };
  if (m && DECKS[m[1]]) { s.mode = 'deck'; s.deck = +m[1]; if (DECKS[s.deck].rooms[m[2]]) { s.mode = 'room'; s.room = m[2]; } else if (PLOTS[m[2]]) s.plot = m[2]; }
  return s;
}
const write = (s) => '#' + (s.deck ? `deck-${s.deck}${s.room || s.plot ? '/' + (s.room || s.plot) : ''}` : 'ship') + (s.place !== 'sea' ? '@' + s.place : '');
let state = { mode: 'ship', deck: 0, room: '', plot: '', place: 'sea' };
let api = null;
function go(next, { push = true } = {}) {
  const s = { ...state, ...next }; if (!next.place) s.place = state.place;
  if (push && write(s) !== location.hash) history.pushState(null, '', write(s));
  const was = state; state = s; paint(was); api?.move(was, s);
}
const here_ = (h) => /^#(ship|deck-|$)/.test(h) || h === '' || h.startsWith('#@');
addEventListener('popstate', () => { if (here_(location.hash)) { const s = read(); go({ ...s, place: s.place || 'sea' }, { push: false }); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#deck-"], a[data-go]'); if (!a) return; e.preventDefault();
  const m = a.getAttribute('href').slice(1).match(/^deck-(\d)\/?([a-z]*)/); if (hero.getBoundingClientRect().top < -80) { const f = () => hero.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); f(); }
  if (!m) return go({ mode: 'ship', deck: 0, room: '', plot: '' });
  const id = m[2], plot = PLOTS[id] ? id : ''; go({ mode: 'deck', deck: +m[1], room: '', plot });
});

/* ---------- words and controls */
function paint(was) {
  const { mode, deck, room, plot, place } = state, d = DECKS[deck]; hero.dataset.mode = mode;
  $$('[data-deck]').forEach((a) => { const on = +a.dataset.deck === deck; a.classList.toggle('now', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  const r = $(`[name=place][value=${place}]`); if (r) r.checked = true;
  if (mode === 'ship') { card.hidden = true; live.textContent = tt('The whole ship.', 'E gjithë anija.'); } else {
    const rm = d.rooms[room], pl = PLOTS[plot]; const focused = card.contains(document.activeElement) && document.activeElement.className;
    if (was.deck !== deck || card.hidden) { card.hidden = true; void card.offsetWidth; }
    $('.back').textContent = mode === 'room' ? tt(`Back to deck ${deck}`, `Kthehuni te kuverta ${deck}`) : tt('Back to the ship', 'Kthehuni te anija'); $('.card h2').textContent = rm ? rm.name : pl ? pl.name : d.name;
    $('.card p').textContent = rm ? rm.text : pl ? tt('This one is not furnished yet, so it is shown closed. Ask us for the plan, or look into the rooms next door.', 'Kjo s’është mobiluar ende, ndaj shfaqet e mbyllur. Na kërkoni planin ose shihni dhomat ngjitur.') : d.text;
    $('.rooms').innerHTML = Object.entries(d.rooms).map(([k, v]) => `<li><button type="button" data-room="${k}"${k === room ? ' aria-current="true"' : ''}>${v.name}</button></li>`).join(''); card.hidden = false;
    if (focused === 'back') $('.back').focus(); else if (focused === '' && room) $(`[data-room=${room}]`)?.focus();
    live.textContent = `${tt('Deck', 'Kuverta')} ${deck}. ${$('.card h2').textContent}. ${$('.card p').textContent}`;
  }
  hint.classList.remove('gone'); hint.textContent = mode === 'room' ? tt('Drag to look around', 'Tërhiqni për të parë përreth') : mode === 'deck' ? tt('Choose a room, or drag to turn', 'Zgjidhni një dhomë ose tërhiqeni për ta rrotulluar') : phone() ? tt('Drag to turn the ship', 'Tërhiqeni për ta rrotulluar anijen') : tt('Drag to turn her. Choose a deck to open it.', 'Tërhiqeni për ta rrotulluar. Zgjidhni një kuvertë për ta hapur.'); used = false;
  here.classList.toggle('on', mode === 'room');
}
let used = false; const usedHint = () => { if (!used) { used = true; setTimeout(() => hint.classList.add('gone'), 900); } };
$('.back').addEventListener('click', () => up());
const up = () => (state.mode === 'room' ? go({ mode: 'deck', room: '' }) : go({ mode: 'ship', deck: 0, room: '', plot: '' }));
$('.rooms').addEventListener('click', (e) => { const b = e.target.closest('[data-room]'); if (b) go({ mode: 'room', room: b.dataset.room, plot: '' }); });
$$('[name=place]').forEach((i) => i.addEventListener('change', () => go({ place: i.value })));
addEventListener('ship:place', (e) => { hero.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); go({ place: e.detail }); });

const first = read(); if (first.place) state.place = first.place; Object.assign(state, { mode: first.mode, deck: first.deck, room: first.room, plot: first.plot }); paint({}); hero.dataset.tone = PLACES[state.place].tone;
build().catch((e) => { console.warn(e); canvas.remove(); });

/* ---------- the ship */
async function build() {
  const s = await createStage(canvas, { fov: 30, near: 0.12, far: 6000, exposure: 1.0, environment: 1, shadows: true, toneMapping: NeutralToneMapping });
  const { renderer, scene, camera } = s; const indoorEnv = scene.environment; renderer.shadowMap.autoUpdate = false; if (import.meta.env.DEV) window.__ship = { s };
  const photos = makePhotos(scene, renderer, s.invalidate, small);
  const sky = makeSky(), sea = makeSea(), out = new Group(); out.add(sky, sea); scene.add(out);
  const sun = new DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  const paintDome = makeDome(renderer); const skyScene = new Scene(); const pm = new PMREMGenerator(renderer);
  /* place and light */
  const extSky = { value: PLACES.sea.amb.clone() }, extLamp = { value: 0 }, inSky = { value: PLACES.sea.room.clone() }, inLamp = { value: 0.5 }, uWin = { value: 0 }; let inRoom = 0; const gain = () => { extSky.value.copy(cur.amb).multiplyScalar(inRoom ? 2.4 : state.mode === 'ship' ? 1 : 1.3); inSky.value.copy(cur.room).multiplyScalar(inRoom ? 1 : 0.62); }; let cur = { ...PLACES[state.place] }, speed = cur.speed, envRT;
  function light(p) {  extLamp.value = p.lamp; gain(); inLamp.value = p.rlamp; uWin.value = p.win; sun.color.copy(p.keyC); sun.intensity = p.key; scene.environmentIntensity = p.env; speed = p.speed; aim(); }
  function mirrorSky() { const dome = sky; out.remove(dome); skyScene.add(dome); dome.position.set(0, 0, 0); const rt = pm.fromScene(skyScene, 0, 0.1, 4000); out.add(dome); envRT?.dispose(); envRT = rt; scene.environment = rt.texture; }
  function aim() {
    const d = DECKS[state.deck]; let c, r; if (state.mode === 'room') { const e = d.rooms[state.room].eye; c = V(e); r = 21; } else if (state.mode === 'deck') { c = V(d.view.t); r = 40; } else { c = new Vector3(0, 8, 0); r = 76; }
    const l = new Vector3().copy(env.u_sunD.value); if (l.y < 0.24) { l.y = 0.24; l.normalize(); } sun.position.copy(c).addScaledVector(l, 160); sun.target.position.copy(c); sun.target.updateMatrixWorld(); const k = sun.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 20; k.far = 300; k.updateProjectionMatrix(); sun.shadow.normalBias = r > 50 ? 0.07 : 0.025; renderer.shadowMap.needsUpdate = true;
  }
  // eyes adjust: a step indoors or out changes how bright each side looks
  function fadeGain() { const a = extSky.value.clone(), b = inSky.value.clone(); gain(); if (reduced) return; const c = extSky.value.clone(), d = inSky.value.clone(), w = { t: 0 }; extSky.value.copy(a); inSky.value.copy(b); gainTw?.kill(); gainTw = gsap.to(w, { t: 1, duration: 0.8, onUpdate: () => { extSky.value.lerpColors(a, c, w.t); inSky.value.lerpColors(b, d, w.t); dirtyRef = true; } }); } let gainTw;
  mixSky(cur, cur, 1); light(cur); paintDome();

  /* hull */
  const U = {}; for (const n of [3, 4, 5, 6, 7, 8]) U[n] = makeUniforms(extSky, extLamp); const L = {}, glass = {}, ship = new Group(); scene.add(ship);
  const gltf = s.load('/work/models/ship.glb'); let poolside = null;
  const loadPool = async () => { if (state.mode === 'ship' && !reduced) await new Promise((r) => setTimeout(r, 1800)); const p = (await s.load('/work/models/ship-pool.glb')).scene; const hold = new Group(); hold.add(...p.children); dress(hold, true); await renderer.compileAsync(L[7], camera, scene); L[7].children.forEach((o) => { o.visible = true; }); renderer.shadowMap.needsUpdate = true; dirtyRef = true; s.invalidate(); };
  // sea and sky are there at once; the ship steams in when she has arrived
  const cam = { p: new Vector3(), q: new Quaternion(), fov: 30, ox: 0, oy: 0 }; const orbit = { az: 0, pol: 0, r: 0, t: new Vector3() }, look = { yaw: 0, pitch: 0, y0: 0, p0: 0 }; let flight = null, dirtyRef = true;
  const dress = (root, quiet) => { for (const o of [...root.children]) {
    const n = o.name.match(/^([LPW])?(\d)?/), lv = +(o.name.match(/\d/) || [3])[0]; if (!L[lv]) { L[lv] = new Group(); ship.add(L[lv]); } if (quiet) o.visible = false; L[lv].add(o); const suf = o.name.slice(2);
    o.traverse((m) => { if (!m.isMesh) return; const src = m.material;
      if (suf === 'w') { m.material = windows(U[lv], uWin); m.castShadow = false; (glass[lv] ||= []).push([m, m.material, clear(U[lv], '#CFE6E6', 0.08)]); }
      else if (suf === 'g') { m.material = clear(U[lv]); m.castShadow = false; }
      else if (o.name === 'W7') { m.material = pool(U[7], env.uTime, false); m.castShadow = false; }
      else if (o.name === 'Name') { m.material = nameplate(src.color); m.castShadow = false; }
      else m.material = surface(src, U[lv]); });
  } };
  /* a lit edge for the deck under the pointer, and boxes to point at */
  const picks = ORDER.map((n) => { const b = { 7: [-44, 27, 15.2, 18.4, 10.8], 6: [-54, 32, 12, 15.1, 10.8], 5: [-64, 37, 8.95, 11.9, 10.8], 4: [-66, 58, 5.7, 8.9, 10.4] }[n]; const m = new Mesh(boxOf(b), new MeshBasicMaterial({ visible: false })); m.userData.deck = n; m.updateMatrixWorld(); return m; });
  const decksUp = (n) => ORDER.filter((k) => k > n).concat(8);

  /* one deck at a time: plan, walls, furniture, light */
  const loaded = new Map(); let open = null;
  const fetchDeck = (n) => { if (!loaded.has(n)) { const p = s.load(`/work/models/ship-deck${n}.glb`); p.catch(() => loaded.delete(n)); loaded.set(n, p); } return loaded.get(n); };
  function drawPlan(n) {
    const grp = new Group(), y = DECKS[n].floor + 0.05, mat = new MeshBasicMaterial({ color: '#E9A45F' }); const box = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    PLANS[n].forEach(([a, b, c, d], i) => { const m = new Mesh(box, mat), l = Math.hypot(c - a, d - b); m.position.set(a, y, -b); m.rotation.y = Math.atan2(d - b, c - a); m.scale.set(0.001, 1, 0.11); grp.add(m); reduced ? m.scale.setX(l) : gsap.to(m.scale, { x: l, duration: 0.55, delay: 0.25 + i * 0.05, ease: 'power2.inOut' }); }); scene.add(grp); return grp;
  }
  function openDeck(n) { if (open?.n === n) return open.p; closeDeck(); const p = buildDeck(n); open.p = p; return p; }
  async function buildDeck(n) {
    const o = open = { n, group: new Group(), dead: false, tex: [], u: makeUniforms(inSky, { value: 0 }) }; o.lampT = o.u.uLamp; o.u.uFloor.value = DECKS[n].floor - 0.05; o.u.uRise.value = 0; o.u.uGrow.value = 0; o.u.uFlat.value = 1; o.plan = drawPlan(n); const t0 = performance.now();
    const [gl] = await Promise.all([fetchDeck(n), new Promise((r) => setTimeout(r, reduced ? 0 : 900))]); if (o.dead) return o;
    const map = { sky: { value: null }, lamp: { value: null } }, cmap = { sky: { value: null }, lamp: { value: null } }; const grey = await lightTexture(GREY); map.sky.value = map.lamp.value = cmap.sky.value = cmap.lamp.value = grey; o.maps = [map, cmap]; o.cu = { ...o.u, uGone: { value: 1 }, uGrow: { value: 99 }, uRise: { value: 9 } };
    const v = DECKS[n].view.t; o.u.uFrom.value = new Vector2(v[0], v[2]);
    const root = gl.scene.clone(true); root.traverse((m) => { if (!m.isMesh) return; const part = partOf(m), src = m.material; m.castShadow = m.receiveShadow = true;
      if (part === 'K') m.material = surface(src, o.u, { env: indoorEnv, shell: true }); else if (part === 'S') m.material = surface(src, o.u, { map, env: indoorEnv, shell: true }); else if (part === 'C') { m.material = surface(src, o.cu, { map: cmap, env: indoorEnv, shell: true }); (o.ceil ||= []).push(m); m.castShadow = false; } else if (part === 'CG') { m.material = glow(o.cu); m.castShadow = false; (o.ceil ||= []).push(m); } else if (part === 'G') { m.material = glow(o.u); m.castShadow = false; } else if (part === 'W') { m.material = pool(o.u, env.uTime, true); m.castShadow = false; } else m.material = surface(src, o.u, { env: indoorEnv, grow: true }); });
    o.ceil?.forEach((m) => { m.visible = false; }); o.group.add(root); o.group.traverse((m) => { m.frustumCulled = false; }); await renderer.compileAsync(o.group, camera, scene); if (o.dead) return o; scene.add(o.group);
    const lightUp = Promise.all(['sky', 'lamp'].map((k) => lightTexture(`/work/ship-tex-${n}-${k}.webp`))).then((t) => { if (o.dead) return t.forEach((x) => x.dispose()); map.sky.value = t[0]; map.lamp.value = t[1]; o.tex.push(...t); t.forEach((x) => renderer.initTexture(x)); });
    o.ceiling = () => (o.ceilP ||= Promise.all(['sky', 'lamp'].map((k) => lightTexture(`/work/ship-tex-${n}-c-${k}.webp`))).then((t) => { if (o.dead) return t.forEach((x) => x.dispose()); cmap.sky.value = t[0]; cmap.lamp.value = t[1]; o.tex.push(...t); s.invalidate(); }));
    if (reduced) { o.u.uRise.value = 9; o.u.uGrow.value = 99; await lightUp; o.u.uFlat.value = 0; o.lampT.value = inLamp.value; o.lit = true; o.plan.visible = false; } else {
      const tl = gsap.timeline({ onUpdate: () => { shadowTick(); } }); o.tl = tl; tl.to(o.u.uRise, { value: 2.9, duration: 0.8, ease: 'power2.out' }, 0).set(o.u.uRise, { value: 9 }).to(o.u.uGrow, { value: 34, duration: 1.5, ease: 'power1.inOut' }, 0.35).set(o.u.uGrow, { value: 99 }).call(() => { o.plan.visible = false; }, null, 0.9);
      lightUp.then(() => { if (o.dead) return; gsap.to(o.u.uFlat, { value: 0, duration: 0.9, delay: Math.max(0, 0.9 - tl.time()) }); gsap.to(o.lampT, { value: inLamp.value, duration: 1.2, delay: Math.max(0, 1.1 - tl.time()), onComplete: () => { o.lit = true; } }); });
    }
    o.ready = true; renderer.shadowMap.needsUpdate = true; s.invalidate(); return o;
  }
  function closeDeck() {
    const o = open; if (!o) return; open = null; o.dead = true; o.tl?.kill(); scene.remove(o.group, o.plan); const drop = () => { o.group.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); o.tex.forEach((t) => t.dispose()); }; drop(); loaded.delete(o.n);
  }
  const P7 = (on) => L[7].children.forEach((c) => { if (c.name === 'P7') c.visible = on; });
  let tickN = 0; const shadowTick = () => { if (++tickN % 5 === 0) renderer.shadowMap.needsUpdate = true; };

  const kept = [];
  async function prepare() {
    const g = new Group(), t = new BoxGeometry(1, 1, 1), c = t.clone(); c.setAttribute('color', new BufferAttribute(new Float32Array(c.attributes.position.count * 4), 4)); const map = { sky: { value: null }, lamp: { value: null } }, o = makeUniforms(inSky, inLamp); const add = (geo, m) => g.add(new Mesh(geo, m)); const src = (name) => ({ name, color: '#fff', roughness: 0.5, metalness: name === 'brass' ? 0.9 : 0 });
    for (const n of ['lacq', 'plain', 'green', 'teakf', 'cut', 'tilef', 'tilew', 'ceil', 'walnut', 'brass']) add(t, surface(src(n), o, { map, env: indoorEnv, shell: true }));
    for (const n of ['walnut', 'brass', 'linen', 'rust', 'sea', 'white', 'leather', 'stone', 'stone2', 'china', 'green', 'oak', 'steel', 'black', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'paper', 'leaf', 'leaf2', 'bark', 'terra', 'sand', 'moss', 'mustard', 'wine', 'rug1', 'rug2', 'rug3', 'fruit', 'mirror', 'plain', 'lacq']) add(c, surface(src(n), o, { env: indoorEnv, grow: true }));
    for (const n of ['cap', 'capl']) add(c, surface(src(n), o, { env: indoorEnv, shell: true })); add(t, glow(o)); add(t, pool(o, env.uTime, true)); add(t, clear(o)); g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); kept.push(g); await renderer.compileAsync(g, camera, scene);
  }

  /* deck above lifts away */
  const lift = Object.fromEntries([4, 5, 6, 7, 8].map((n) => [n, 0]));
  function setLift(n, v) { lift[n] = v; const k = L[n]; if (!k) return; k.position.y = v * v * (6 + (n - 3) * 2.2); U[n].uGone.value = MathUtils.smoothstep(v, 0.35, 0.95); k.visible = v < 0.97; }
  function liftTo(deck, instant) { for (const n of [4, 5, 6, 7, 8]) { const v = deck && n > deck ? 1 : 0; if (lift[n] === v || !L[n]) continue; gsap.killTweensOf(lift, `d${n}`); if (instant || reduced) { setLift(n, v); renderer.shadowMap.needsUpdate = true; dirtyRef = true; } else { const w = { v: lift[n] }; L[n].visible = true; tw[n]?.kill(); tw[n] = gsap.to(w, { v, duration: v ? 1.05 : 0.95, delay: v ? (8 - n) * 0.09 : (n - 4) * 0.07, ease: v ? 'power2.in' : 'power2.out', onUpdate: () => { setLift(n, w.v); shadowTick(); dirtyRef = true; }, onComplete: () => { renderer.shadowMap.needsUpdate = true; dirtyRef = true; } }); } } }
  const tw = {};
  function clearGlass(deck) { for (const n of [4, 5, 6, 7, 8]) glass[n]?.forEach(([m, a, b]) => { m.material = n === deck ? b : a; m.renderOrder = n === deck ? 3 : 0; }); }

  /* camera */
  const fit = () => { const a = canvas.clientWidth / canvas.clientHeight; return a > 1.5 ? 1 : (1.5 / a) ** (a < 0.8 ? 0.62 : 0.8); };
  const SHIP = { t: [2, 9.5, 0], r: 160, az: 40, pol: 82, fov: 34 };
  function base(st) { const d = DECKS[st.deck]; if (st.mode === 'ship') { const h = canvas.clientHeight, fov = Math.atan(h / 2 / focal(canvas.clientWidth, h)) / D2R * 2; return isTall() ? { ...SHIP, r: 321.1, az: 24, pol: 76, fov } : { ...SHIP, fov }; } const v = { ...d.view, fov: 36 }; v.r *= fit(); if (st.plot) { const p = PLOTS[st.plot]; v.t = [(p.x[0] + p.x[1]) / 2, d.floor, (p.z[0] + p.z[1]) / 2]; v.r = 46 * fit(); } return v; }
  const place = (o) => { const sp = Math.sin(o.pol * D2R); return new Vector3(o.t.x + o.r * sp * Math.cos(o.az * D2R), o.t.y + o.r * Math.cos(o.pol * D2R), o.t.z + o.r * sp * Math.sin(o.az * D2R)); };
  const tmp = new Vector3(), tmp2 = new Vector3(); const helper = camera.clone();
  function pose(st) { // where the camera ends up
    const w = canvas.clientWidth, h = canvas.clientHeight, con = $('.console').offsetHeight;
    if (st.mode === 'room') { const r = DECKS[st.deck].rooms[st.room]; const e = V(r.eye); tmp.copy(V(r.look)).sub(e); look.y0 = Math.atan2(-tmp.x, -tmp.z); look.p0 = Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)); look.yaw = look.y0; look.pitch = look.p0; look.vy = look.vp = 0; return { p: e, q: lookQ(), fov: r.fov + (w / h < 1 ? 14 : 0), ox: 0, oy: con * 0.5 }; }
    const b = base(st); orbit.t.copy(V(b.t)); orbit.r = b.r; orbit.az = b.az; orbit.pol = b.pol; orbit.vaz = orbit.vpol = 0; helper.position.copy(place(orbit)); helper.lookAt(orbit.t);
    return { p: helper.position.clone(), q: helper.quaternion.clone(), fov: b.fov, ox: st.mode === 'deck' && w > 900 ? -150 : st.mode === 'ship' && w > 900 && !isTall() ? -w * 0.05 : 0, oy: con * (st.mode === 'ship' ? (isTall() ? 0.1 : -0.34) : 0.36) - (st.mode === 'deck' && w < 760 ? 60 : 0) };
  }
  const lookQ = () => new Quaternion().setFromAxisAngle(tmp2.set(0, 1, 0), look.yaw).multiply(new Quaternion().setFromAxisAngle(tmp.set(1, 0, 0), look.pitch));
  function apply() { const w = canvas.clientWidth, h = canvas.clientHeight; camera.position.copy(cam.p); camera.quaternion.copy(cam.q); camera.fov = cam.fov; camera.setViewOffset(w, h, cam.ox, cam.oy, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.set(camera.position.x, 0, camera.position.z); dirtyRef = true; }
  function fly(to, dur, over) {
    const a = { p: cam.p.clone(), q: cam.q.clone(), fov: cam.fov, ox: cam.ox, oy: cam.oy }; if (reduced || !dur) { flight = null; Object.assign(cam, { p: to.p.clone(), q: to.q.clone(), fov: to.fov, ox: to.ox, oy: to.oy }); apply(); return Promise.resolve(); }
    const d = a.p.distanceTo(to.p); const c1 = a.p.clone().lerp(to.p, 0.3), c2 = a.p.clone().lerp(to.p, 0.75);
    if (over === 'in') { c1.copy(a.p).lerp(to.p, 0.45); c1.y = Math.max(a.p.y, to.p.y + 9); c2.copy(to.p); c2.y += 8; } else if (over === 'out') { c1.copy(a.p); c1.y += 9; c2.copy(to.p).lerp(a.p, 0.35); c2.y = Math.max(to.p.y, a.p.y + 9); } else if (over === 'hop') { c1.copy(a.p); c1.y += 7 + d * 0.25; c2.copy(to.p); c2.y += 7 + d * 0.25; } else { const lift_ = Math.min(26, d * 0.16); c1.y += lift_; c2.y += lift_; }
    return new Promise((res) => { flight = { a, to, c1, c2, t: 0, dur, res }; s.invalidate(); });
  }
  function stepFlight(dt) {
    const f = flight; f.t = Math.min(1, f.t + dt / f.dur); const t = ease(f.t), i = 1 - t; cam.p.set(0, 0, 0).addScaledVector(f.a.p, i * i * i).addScaledVector(f.c1, 3 * i * i * t).addScaledVector(f.c2, 3 * i * t * t).addScaledVector(f.to.p, t * t * t); cam.q.copy(f.a.q).slerp(f.to.q, t); cam.fov = lerp(f.a.fov, f.to.fov, t); cam.ox = lerp(f.a.ox, f.to.ox, t); cam.oy = lerp(f.a.oy, f.to.oy, t); apply(); if (f.t >= 1) { flight = null; f.res(); }
  }
  // the picture is up whenever she lies at sea, at noon, seen from the resting camera; left alone after a turn, the camera drifts back to it
  let placeTw, atHome = true, turned = 0, bare = false;
  function rest() { const on = state.mode === 'ship' && state.place === 'sea' && atHome && !flight && !placeTw?.isActive(); still.show(on); const b = still.covers; if (b !== bare) { bare = b; ship.visible = out.visible = !b; if (!b) dirtyRef = true; } }
  let run = 0;
  async function move(was, now) {
    const id = ++run; photos.want(now); if (was.place !== now.place) changePlace(now.place); hot(0); tags(); const same = was.mode === now.mode && was.deck === now.deck && was.room === now.room && was.plot === now.plot; if (same) return;
    fadeGain(); const leaving = was.mode === 'room'; if (leaving) { openTop(true); }
    if (now.mode === 'ship') { clearGlass(0); liftTo(0); aim(); await fly(pose(now), 1.7, leaving ? 'out' : ''); if (id !== run) return; atHome = true; closeDeck(); s.invalidate(); renderer.shadowMap.needsUpdate = true; tags(); return; }
    clearGlass(now.deck); liftTo(now.deck); mark(now.plot); const p = openDeck(now.deck);
    if (now.mode === 'deck') { aim(); await Promise.all([fly(pose(now), leaving && was.deck === now.deck ? 1.4 : 1.7, leaving ? 'out' : '')]); await p; if (id !== run) return; tags(); s.invalidate(); return; }
    // a room: if the deck is not there yet, wait above it first
    if (was.deck !== now.deck || !open?.ready) { if (!reduced) { const d = pose({ ...now, mode: 'deck', plot: '' }); await fly(d, 1.4, leaving ? 'out' : ''); } await p; if (id !== run) return; if (!reduced && !open.lit) await new Promise((r) => setTimeout(r, 900)); if (id !== run) return; }
    const o = await p; await o.ceiling?.(); if (id !== run) return; const to = pose(now); aim(); const hop = leaving && was.deck === now.deck; const f = fly(to, hop ? 1.8 : 1.6, hop ? 'hop' : 'in'); if (!reduced) setTimeout(() => { if (id === run) openTop(false); }, (hop ? 1.8 : 1.6) * 760); else openTop(false, true); await f; if (id !== run) return; tags(); s.invalidate();
  }
  // the ceiling and the decks above come back once we are inside
  function openTop(yes, now) {
    const o = open; if (!o?.ceil) return; gsap.killTweensOf(o.cu.uGone);
    if (yes) { inRoom = 0; P7(true); fadeGain(); o.ceil.forEach((m) => { m.visible = true; }); for (const n of [5, 6, 7, 8]) if (n > o.n) setLift(n, 1); gsap.to(o.cu.uGone, { value: 1, duration: reduced ? 0 : 0.35, onComplete: () => o.ceil.forEach((m) => { m.visible = false; }) }); renderer.shadowMap.needsUpdate = true; return; }
    inRoom = 1; o.ceil.forEach((m) => { m.visible = true; }); const done = () => { for (const n of [5, 6, 7, 8]) if (n > o.n) { tw[n]?.kill(); setLift(n, n === o.n + 1 ? 0 : 1); } P7(o.n === 7); fadeGain(); o.ceil.forEach((m) => { m.castShadow = true; }); renderer.shadowMap.needsUpdate = true; s.invalidate(); };
    if (now) { o.cu.uGone.value = 0; done(); } else gsap.to(o.cu.uGone, { value: 0, duration: 0.42, onComplete: done });
  }
  let plotMesh; function mark(id) { if (plotMesh) { scene.remove(plotMesh); plotMesh = null; } const p = PLOTS[id]; if (!p) return; plotMesh = new Mesh(new PlaneGeometry(p.x[1] - p.x[0] - 0.2, p.z[1] - p.z[0] - 0.2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#D9793A', transparent: true, opacity: 0.85 })); plotMesh.position.set((p.x[0] + p.x[1]) / 2, DECKS[p.deck].floor + 2.62, (p.z[0] + p.z[1]) / 2); scene.add(plotMesh); if (!reduced) gsap.from(plotMesh.material, { opacity: 0, duration: 0.7, delay: 1.1 }); }

  /* place: sky, sea and lamps change together */
  function changePlace(name) {
    const from = { ...cur, sunD: env.u_sunD.value.clone() }; for (const k of Object.keys(from)) if (from[k]?.clone) from[k] = from[k].clone(); const to = PLACES[name]; const w = { t: 0 }; gsap.killTweensOf(cur);
    const step = () => { const t = w.t; mixSky(from, to, t); paintDome(); for (const k of ['amb', 'room', 'keyC']) cur[k] = from[k].clone().lerp(to[k], t); for (const k of ['key', 'lamp', 'win', 'env', 'rlamp', 'speed']) cur[k] = lerp(from[k], to[k], t); for (const k of ['top', 'mid', 'hor', 'sunC', 'deep', 'shoal', 'r1', 'r2']) cur[k] = env['u_' + k].value; for (const k of ['ridge', 'city', 'cloud', 'star', 'chop']) cur[k] = env['u_' + k].value; light(cur); if (open?.lit) open.lampT.value = cur.rlamp; dirtyRef = true; s.invalidate(); };
    placeTw?.kill(); setTimeout(() => { hero.dataset.tone = to.tone; }, reduced ? 0 : 500); if (reduced) { w.t = 1; step(); mirrorSky(); dirtyRef = true; return; } let n = 0; placeTw = gsap.to(w, { t: 1, duration: 1.8, ease: 'sine.inOut', onUpdate: () => { step(); if (++n % 24 === 0) mirrorSky(); }, onComplete: () => { step(); mirrorSky(); dirtyRef = true; } });
  }

  /* labels */
  const call = document.createElement('div'); call.className = 'call'; call.innerHTML = '<b></b><span></span>'; tagBox.append(call); let tagList = [];
  function tags() { tagList.forEach((t) => t.el.remove()); tagList = []; if (state.mode !== 'deck' || !open?.ready || flight || state.plot) return; for (const [k, r] of Object.entries(DECKS[state.deck].rooms)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag off'; b.textContent = r.name; b.onclick = () => go({ mode: 'room', room: k }); tagBox.append(b); tagList.push({ el: b, p: V(r.tag) }); } apply(); requestAnimationFrame(() => tagList.forEach((t) => t.el.classList.remove('off'))); s.invalidate(); }
  const proj = new Vector3(); function put(el, p, dx = -0.5, dy = -0.5) { proj.copy(p).project(camera); const w = canvas.clientWidth, h = canvas.clientHeight; const x = MathUtils.clamp((proj.x * 0.5 + 0.5) * w + dx * el.offsetWidth, 12, w - el.offsetWidth - 12), y = MathUtils.clamp((0.5 - proj.y * 0.5) * h + dy * el.offsetHeight, 70, h - $('.console').offsetHeight - el.offsetHeight - 12); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  let hotDeck = 0; function hot(n) { if (n === hotDeck) return; hotDeck = n; still.hot(n); $$('[data-deck]').forEach((a) => a.classList.toggle('hot', +a.dataset.deck === n)); for (const k of ORDER) gsap.to(U[k].uHot, { value: k === n ? 1 : 0, duration: reduced ? 0 : 0.28, onUpdate: () => s.invalidate() }); call.classList.toggle('on', !!n && state.mode === 'ship' && !phone()); if (n) { call.firstChild.textContent = `${tt('Deck', 'Kuverta')} ${n}: ${DECKS[n].name}`; call.lastChild.textContent = DECKS[n].short; fetchDeck(n).catch(() => {}); } s.invalidate(); }
  $$('.console [data-deck]').forEach((a) => { const n = +a.dataset.deck; a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { if (state.mode === 'ship') { hotAt = null; hot(n); } else fetchDeck(n).catch(() => {}); } }); a.addEventListener('pointerleave', () => hot(0)); a.addEventListener('focus', () => { if (state.mode === 'ship') { hotAt = null; hot(n); } }); a.addEventListener('blur', () => hot(0)); });

  /* hands */
  const ray = new Raycaster(), ptr = new Vector2(); let hotAt = null, drag = null;
  const pick = (e) => { const b = canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(picks, false)[0]; return h ? { n: h.object.userData.deck, x: e.clientX - b.left, y: e.clientY - b.top } : null; };
  stageEl.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0, id: e.pointerId, touch: e.pointerType !== 'mouse', t: performance.now() }; orbit.vaz = orbit.vpol = look.vy = look.vp = 0; if (!drag.touch) stageEl.setPointerCapture(e.pointerId); });
  stageEl.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved > 5) { usedHint(); hot(0); }
      if (flight && !flight.intro) { if (drag.moved < 24) return; const f = flight; if (f.t > 0.75) return; }
      if (flight) return; const w = canvas.clientWidth; if (state.mode === 'room') { const k = (camera.fov * D2R) / canvas.clientHeight * 1.05; look.yaw = clampYaw(look.yaw + dx * k); if (!drag.touch) look.pitch = MathUtils.clamp(look.pitch + dy * k, look.p0 - 0.42, look.p0 + 0.48); look.vy = dx * k * 60; look.vp = 0; } else { orbit.az += (dx / w) * 190; orbit.vaz = (dx / w) * 190 * 60; if (!drag.touch) { orbit.pol = clampPol(orbit.pol - (dy / canvas.clientHeight) * 70); orbit.vpol = 0; } } manual(); s.invalidate(); return; }
    if (e.pointerType === 'mouse' && state.mode === 'ship' && !flight) { hotAt = pick(e); hot(hotAt ? hotAt.n : 0); stageEl.classList.toggle('point', !!hotAt); } else stageEl.classList.remove('point');
  });
  const end = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type === 'pointerup' && d.moved < 7 && !flight && state.mode === 'ship') { const h = pick(e); if (h) return go({ mode: 'deck', deck: h.n, room: '', plot: '' }); } if (performance.now() - d.t > 1e5) return; s.invalidate(); };
  stageEl.addEventListener('pointerup', end); stageEl.addEventListener('pointercancel', end); stageEl.addEventListener('pointerleave', () => { if (!drag) hot(0); });
  const clampYaw = (y) => { const a = photos.reach(camera.fov, camera.aspect); return MathUtils.clamp(y, look.y0 - a, look.y0 + a); }, clampPol = (p) => (state.mode === 'ship' ? MathUtils.clamp(p, 40, 87.5) : MathUtils.clamp(p, 18, 62));
  function manual() { if (state.mode === 'ship') { turned = clock; atHome = false; rest(); } if (state.mode === 'room') cam.q.copy(lookQ()); else { helper.position.copy(place(orbit)); helper.up.set(0, 1, 0); helper.lookAt(orbit.t); cam.p.copy(helper.position); cam.q.copy(helper.quaternion); } apply(); }
  stageEl.addEventListener('keydown', (e) => {
    const k = e.key; if (k === 'Escape') { if (state.mode !== 'ship') { e.preventDefault(); up(); } return; } if (!/^Arrow|Enter$/.test(k)) return; e.preventDefault(); usedHint();
    if (k === 'Enter') { if (state.mode === 'ship') go({ mode: 'deck', deck: hotDeck || 6, room: '', plot: '' }); else if (state.mode === 'deck') go({ mode: 'room', room: Object.keys(DECKS[state.deck].rooms)[0], plot: '' }); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const d = k === 'ArrowLeft' ? -1 : 1; if (flight) return; if (reduced) { if (state.mode === 'room') look.yaw = clampYaw(look.yaw - d * 0.26); else orbit.az += d * 12; manual(); s.invalidate(); } else { if (state.mode === 'room') look.vy = -d * 1.5; else orbit.vaz = d * 70; s.invalidate(); } return; }
    const d = k === 'ArrowUp' ? 1 : -1; if (state.mode === 'ship') { hotAt = null; hot(MathUtils.clamp((hotDeck || (d > 0 ? 3 : 8)) + d, 4, 7)); } else { const n = MathUtils.clamp(state.deck + d, 4, 7); if (n !== state.deck) go({ mode: 'deck', deck: n, room: '', plot: '' }); }
  });
  hero.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.mode !== 'ship' && !stageEl.contains(e.target)) up(); });

  /* frame */
  const mirror = makeMirror(renderer, scene, () => [sea, sky, sun, tagBox && open?.group, open?.plan, plotMesh, L[7]?.children.find((c) => c.name === 'P7')].filter((o) => o && o !== sun)); const dpr = () => renderer.getPixelRatio();
  s.onResize((w, h) => { mirror.size(w * dpr() * (small ? 0.4 : 0.5), h * dpr() * (small ? 0.4 : 0.5)); if (!flight) { const keep = { az: orbit.az, pol: orbit.pol, yaw: look.yaw, pitch: look.pitch }; set(); if (live0 && !(state.mode === 'ship' && atHome)) { orbit.az = keep.az; orbit.pol = keep.pol; look.yaw = keep.yaw; look.pitch = keep.pitch; manual(); } } apply(); });
  let live0 = false, clock = 0, refN = 0; const lx = $('.profile');
  s.onFrame((dt) => {
    if (reduced) { env.uTime.value = 12; env.uFlow.value = 40; } else { env.uTime.value += dt; env.uFlow.value += dt * 6.5 * speed; clock += dt; }
    if (!reduced && !atHome && state.mode === 'ship' && state.place === 'sea' && !flight && !drag && Math.abs(orbit.vaz || 0) < 0.5 && clock - turned > 4) { const id = run; fly(pose(state), 2.2).then(() => { if (id === run && state.mode === 'ship') atHome = true; }); }
    if (flight) stepFlight(dt); else if (!drag && !reduced) { // carry on turning a little after letting go
      const f = Math.exp(-dt * 3.4); if (state.mode === 'room' && Math.abs(look.vy || 0) > 0.01) { look.yaw = clampYaw(look.yaw + look.vy * dt); look.vy *= f; manual(); } else if (state.mode !== 'room' && Math.abs(orbit.vaz || 0) > 0.3) { orbit.az += orbit.vaz * dt; orbit.vaz *= f; manual(); } }
    if (live0) rest(); const inside = state.mode === 'room' && !flight && inRoom && !placeTw?.isActive() && !gsap.isTweening(open?.cu?.uGone || {}); if (photos.step(dt, state, inside, camera.position, look.y0, reduced) && inside) { const y = clampYaw(look.yaw); if (y !== look.yaw) { look.yaw = y; look.vy = 0; manual(); } }
    // the world outside heels, not the ship: that keeps her shadows still
    const roll = reduced ? 0 : Math.sin(clock * 0.62) * 0.0062 * env.u_chop.value, pitch = reduced ? 0 : Math.sin(clock * 0.47 + 1) * 0.0028 * env.u_chop.value; const k = state.mode === 'room' ? 1.7 : 0.35; out.rotation.set(roll * k, 0, pitch * k); sky.rotation.set(0, 0, 0);
    if (dirtyRef && !bare && !inRoom && (state.mode === 'ship' || ++refN % 4 === 0 || !flight && !drag)) { mirror.draw(camera); dirtyRef = false; } env.uRefOn.value = inRoom ? 0 : 1;
    if (state.mode === 'ship') { if (call.classList.contains('on')) { if (hotAt) { const w = canvas.clientWidth; const x = Math.min(hotAt.x + 22, w - call.offsetWidth - 12), y = Math.max(70, hotAt.y - call.offsetHeight - 18); call.style.transform = `translate(${x}px,${y}px)`; } else put(call, V(DECKS[hotDeck].call), 0.05, -1.1); } }
    tagList.forEach((t) => put(t.el, t.p)); if (state.mode !== 'ship') { const p = cam.p; const ang = state.mode === 'room' ? (look.yaw * 180) / Math.PI + 90 : 0; here.setAttribute('transform', `translate(${((p.x + 69.5) * 4.4).toFixed(1)} ${((31 - p.y) * 4.4).toFixed(1)}) scale(${Math.cos(ang * D2R).toFixed(3)} 1)`); }
    return !reduced;
  });

  /* entrance: a still picture holds the place, the live sea takes over from it, then the decks light up one after another */
  const set = () => { const p = pose(state); Object.assign(cam, { p: p.p, q: p.q, fov: p.fov, ox: p.ox, oy: p.oy }); apply(); };
  ship.visible = false; set(); await s.start();
  mirrorSky();
  dress((await gltf).scene); if (reduced || state.mode !== 'ship') { poolside = loadPool(); await poolside; }
  let st = { ...state }; clearGlass(st.deck); aim(); gain();
  if (st.mode !== 'ship') { liftTo(st.deck, true); const o = await openDeck(st.deck); mark(st.plot); if (st.mode === 'room') { await o.ceiling(); o.tl?.progress(1); o.plan.visible = false; o.u.uFlat.value = 0; o.lampT.value = cur.rlamp; o.lit = true; openTop(false, true); } }
  await renderer.compileAsync(ship, camera, scene); ship.visible = true; for (const o of [L[3], L[5]]) o.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; dirtyRef = true;
  live0 = true; api = { move }; const changed = write(st) !== write(state);
  set(); await new Promise((q) => setTimeout(q, 120)); canvas.classList.add('on'); atHome = state.mode === 'ship'; still.lights(); rest();
  if (!reduced && st.mode === 'ship' && !changed) [...ORDER].reverse().forEach((n, k) => { const show = (on) => { $$(`[data-deck="${n}"]`).forEach((a) => a.classList.toggle('hot', on)); if (!hotDeck) still.hot(on ? n : 0); }; gsap.timeline({ delay: 0.5 + k * 0.26 }).call(show, [true]).to(U[n].uHot, { value: 1, duration: 0.3, ease: 'power2.out' }).to(U[n].uHot, { value: 0, duration: 0.7, ease: 'power2.in' }, '+=.15').call(show, [false]); });
  hero.dataset.ready = ''; if (changed) move(st, state); else tags(); s.invalidate();
  // the furniture of the pool deck is small from here, so it comes aboard after the entrance
  poolside ||= loadPool(); await poolside;
  // and the finishes of the rooms are prepared while nobody is waiting for them
  if (!reduced) { await new Promise((q) => setTimeout(q, 700)); await prepare(); }
}


function partOf(m) { let o = m; while (o && !/^(S|F|C|CG|G|W|K)$/.test(o.name)) o = o.parent; return o ? o.name : 'F'; }
import { BoxGeometry, BufferAttribute, CanvasTexture, SRGBColorSpace } from 'three';
import { t as tt } from '../lang.js';
// a box whose forward end tapers like the plan of the ship
function boxOf([a, b, y0, y1, w]) { const g = new BoxGeometry(b - a, y1 - y0, w * 2, 24, 1, 1).translate((a + b) / 2, (y0 + y1) / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, (p.getX(i) - (b - 17)) / 17); p.setZ(i, p.getZ(i) * Math.sqrt(Math.max(0.03, 1 - t ** 2.35)) ); } g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
function nameplate(color) { const c = document.createElement('canvas'); c.width = 1400; c.height = 200; const x = c.getContext('2d'); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const draw = () => { x.clearRect(0, 0, 1400, 200); x.save(); x.fillStyle = '#123238'; x.font = '640 150px "Anybody Variable"'; x.fontStretch = 'ultra-expanded'; x.textBaseline = 'middle'; x.letterSpacing = '14px'; const s = 'ELLISANDE', w = x.measureText(s).width; x.translate(700, 100); x.scale(Math.min(1.25, 1340 / w), 1); x.textAlign = 'center'; x.fillText(s, 0, 6); x.restore(); t.needsUpdate = true; }; draw(); document.fonts.load('640 150px "Anybody Variable"').then(draw); return new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
const GREY = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaGj4DwAEBAIAHQ7F3wAAAABJRU5ErkJggg==';
