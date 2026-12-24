// The bakery itself: loading in steps, light, camera (overview, walk, plan), bread that rises and browns, and stock on the shelves.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, ShaderChunk, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3 } from 'three';
import gsap from 'gsap';
import { createStage, reduced, small } from '../stage3d.js';
import { createLight } from './lightmix.js';
import { pts } from './light.js';
import { day, tints } from './sky.js';
import { items, links, nodes, ovenPlan, rooms, stock, views } from './data.js';
import * as draw from './textures.js';
import { makePhotos } from './photo.js';
import { MAX, STEP } from './turn.js';

const V = (x, y, z) => new Vector3(x, z, -y), lerp = MathUtils.lerp, clamp = MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const phone = () => innerWidth <= 760;
// the live server packs files once more on the way and says so in its headers, others do not: only the first bytes tell whether the file is still packed
async function unpack(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); let b = await r.blob(); const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); if (h[0] === 31 && h[1] === 139) b = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob(); return URL.createObjectURL(b); }

export async function createBakery(canvas, S, on) {
  const st = await createStage(canvas, { fov: 30, near: .05, far: 400, exposure: 1, environment: 1, shadows: false, toneMapping: NeutralToneMapping });
  const { scene, camera, renderer } = st, env = scene.environment; scene.environment = null;
  const light = createLight(renderer, small ? 1024 : 2048); light.onchange = () => { light.mix(); st.invalidate(); };
  const world = new Group(); scene.add(world);
  // ------------------------------------------------ first thing you see: the plan, drawn with nothing downloaded
  const plan = (() => {
    const L = [], seg = (x0, y0, x1, y1) => L.push(x0, 0, -y0, x1, 0, -y1), box = (a, b, c, d) => { seg(a, c, b, c); seg(b, c, b, d); seg(b, d, a, d); seg(a, d, a, c); };
    box(0, 13, 0, 9.6); box(.2, 9.24, .2, 4.64); box(.2, 9.24, 4.76, 9.4); box(9.36, 12.8, .2, 4.05); box(9.36, 12.8, 4.15, 9.4); box(5.95, 8.15, 2.55, 3.4); box(8.15, 9.24, 2.55, 3.4); box(5.9, 8.9, 4.2, 4.64); box(3.3, 5.8, 7.75, 9.38); box(1.85, 4.75, 5.67, 6.72); box(6.5, 8.4, 5.72, 6.67); box(.35, 4.35, .24, .72); box(.22, .68, 2.05, 4.35); box(9.55, 10.55, .4, 1.6); box(9.55, 10.55, 1.75, 2.95); box(-1.9, 13.6, -2.8, 11.1);
    for (const [x, y, r] of [[1.55, 1.3, .34], [3.2, 1.3, .34], [1.12, 2.65, .32], [1.12, 3.75, .32], [1.35, 8.2, .36], [12.27, 3.07, .36]]) for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832; seg(x + r * Math.cos(a), y + r * Math.sin(a), x + r * Math.cos(b), y + r * Math.sin(b)); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(L), 3)); const m = new LineSegments(g, new LineBasicMaterial({ color: '#b3132f', transparent: true })); m.position.y = .02; world.add(m); return m;
  })();
  // ------------------------------------------------ materials
  const noLights = ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_(DIR|POINT|SPOT|RECT_AREA)_LIGHTS > 0 \)/g, '#if 0');
  const baked = (o, set) => { const m = new MeshStandardMaterial({ vertexColors: true, lightMap: light.texture(set), roughness: .85, ...o }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', noLights); }; m.customProgramCacheKey = () => 'baked'; return m; };
  let maps = null; const shiny = [];
  const kinds = {
    matte: {}, satin: { roughness: .34, env: .30 }, metal: { roughness: .3, metalness: .72, env: .85 }, leafy: { side: DoubleSide, roughness: .7 }, wood: { roughness: .5, tex: 'wood', env: .14 }, tile: { roughness: .2, tex: 'tile', env: .34 }, check: { roughness: .26, tex: 'check', env: .26 }, brick: { tex: 'brick' }, cloth: { tex: 'cloth', roughness: .95 }, paving: { tex: 'paving' }, print: { tex: 'print', roughness: .6 }, terra: { roughness: .8 }, hot: { roughness: .9, color: '#c08a5a' },
  };
  const dark = new Mesh(new PlaneGeometry(.31, .17), new MeshBasicMaterial({ color: '#0a0b0e', transparent: true, opacity: 0 })); dark.position.copy(V(5.59, 7.736, 1.835)); dark.visible = false; world.add(dark); // the oven display, when it is off
  const mats = {}, glow = {};
  function material(kind, set, node) {
    if (kind === 'glass') return (mats.glass ??= (() => { const m = new MeshPhysicalMaterial({ color: '#e9f4f8', roughness: .04, metalness: 0, transparent: true, opacity: .13, envMap: env, side: DoubleSide, depthWrite: false }); shiny.push([m, .9]); return m; })());
    if (kind === 'glow' || kind === 'neon') return (glow[node] ??= new MeshBasicMaterial({ vertexColors: kind === 'glow', color: '#ffffff', toneMapped: true }));
    const key = kind + set; if (mats[key]) return mats[key];
    const { env: e, tex, ...o } = kinds[kind] ?? {}, m = mats[key] = baked({ ...o, ...(tex ? maps[tex] : {}) }, set); if (e) { m.envMap = env; shiny.push([m, e]); } return m;
  }
  const parts = {}, board = new MeshBasicMaterial({ color: '#ffffff' }); // the menu over the tables
  async function part(file, set) {
    const url = await unpack(`/work/models/bakery-${file}.gz.glb`), g = (await st.load(url)).scene; URL.revokeObjectURL(url); maps ??= Object.fromEntries(['wood', 'tile', 'check', 'brick', 'paving', 'cloth', 'print'].map((k) => [k, draw[k](small ? 1024 : 2048)]));
    for (const o of [...g.children]) { const box = new Group(), pv = pts[o.name]; if (pv && typeof pv[0] === 'number') { box.position.copy(V(...pv)); o.position.sub(box.position); } box.add(o); parts[o.name] = box; o.traverse((m) => { if (m.isMesh) { m.material = material(m.material.name, set, o.name); if (m.material.transparent) m.renderOrder = 3; m.castShadow = m.receiveShadow = false; } }); box.userData.home = box.position.clone(); world.add(box); }
    return g;
  }
  // ------------------------------------------------ the other side of the street, for looking out of the windows
  const far = new Mesh(new CylinderGeometry(27, 27, 9, 48, 1, true, -Math.PI * .62, Math.PI * 1.24), new MeshBasicMaterial({ map: draw.street(), transparent: true, side: BackSide, depthWrite: false })); far.position.copy(V(6.5, 4.8, 4.28)); far.renderOrder = -1; far.visible = false; world.add(far);
  const road = new Mesh(new RingGeometry(4, 27.2, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#59595e' })); road.position.y = -.2; far.add(road); road.position.y -= 4.28;
  // ------------------------------------------------ halos and steam
  const blob = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, b]) => r.addColorStop(a, b)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };
  const haloT = blob([[0, 'rgba(255,222,160,.9)'], [.16, 'rgba(255,206,130,.34)'], [.5, 'rgba(255,190,110,.08)'], [1, 'rgba(255,180,90,0)']]), puffT = blob([[0, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]), shadeT = blob([[0, 'rgba(0,0,0,.62)'], [.45, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]);
  const halos = {}; for (const [k, sz] of [['shop', 6], ['back', 5], ['sign', 7]]) { const m = halos[k] = new SpriteMaterial({ map: haloT, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }); for (const [x, y, z, r] of pts['halo_' + k] ?? []) { const s = new Sprite(m); s.position.copy(V(x, y, z)); s.scale.setScalar(r * sz); s.renderOrder = 4; world.add(s); } }
  const steam = []; for (let i = 0; i < 14; i++) { const s = new Sprite(new SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); s.userData.p = i / 14; s.renderOrder = 4; world.add(s); steam.push(s); }
  // ------------------------------------------------ pastries
  const key = new DirectionalLight('#fff', Math.PI * .86); key.position.set(-.75, 1, .5); scene.add(key); const rim = new DirectionalLight('#fff', Math.PI * .2); rim.position.set(.8, .55, -.6); scene.add(rim);
  const L = new TextureLoader(), food = { mats: {}, geo: {}, inst: {}, sets: {}, level: 0 }, slots = {}, dummy = new Matrix4(), q0 = new Quaternion(), e0 = new Euler(), one = new Vector3(1, 1, 1);
  const zoneOf = { croissant: 'low', bun: 'low', kringle: 'mid', cruller: 'mid', cookie: 'top', pie: 'top', roll: 'wall', loaf: 'wall' };
  let rs = 9; const rnd = () => ((rs = (rs * 16807) % 2147483647) - 1) / 2147483646;
  { // where each piece sits
    const [low, mid, top] = pts.shelves, xm = (low[0][0] + low[0][1]) / 2, tray = (sh, right) => [right ? xm + .035 : sh[0][0] + .035, right ? sh[0][1] - .035 : xm - .035, sh[1] + .03, sh[2] - .02, sh[3] + .0075];
    const lay = (id, [x0, x1, y0, y1, z], cols, rows, rot, jit = .18, zoff = 0) => { slots[id] = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots[id].push({ p: V(lerp(x0, x1, (c + .5) / cols) + (rnd() - .5) * .008, lerp(y0, y1, (r + .5) / rows) + (rnd() - .5) * .008, z + zoff), r: [0, rot + (rnd() - .5) * jit, 0], s: .95 + rnd() * .1, o: r * 100 + ((c * 7) % cols) }); };
    lay('croissant', tray(low, 0), 5, 4, .16); lay('bun', tray(low, 1), 6, 4, 0, 6); lay('kringle', tray(mid, 0), 5, 3, 0, .06); lay('cruller', tray(mid, 1), 5, 3, 0, 3); lay('cookie', tray(top, 0), 5, 4, 0, 6); lay('pie', tray(top, 1), 6, 2, .1, .12);
    // hard rolls on the counter of the bread wall, loaves propped on its shelves
    slots.roll = []; for (let i = 0; i < 28; i++) { const c = i % 14, r = i / 14 | 0; slots.roll.push({ p: V(6.06 + c * .148 + r * .03, 4.36 + r * .13, .942 + r * .012), r: [.1, rnd() * 6, 0], s: 1.1 + rnd() * .1, o: i * 5 % 28 }); }
    slots.loaf = []; for (let i = 0; i < 18; i++) { const c = i % 9, r = i / 9 | 0, bay = c / 3 | 0; slots.loaf.push({ p: V(5.9 + bay + .185 + (c % 3) * .315, 4.45, (r ? 1.62 : 1.28) + .018), r: [.42, (rnd() - .5) * .16, 0], s: 1.02 + rnd() * .08, o: (i * 7) % 18 }); }
    for (const k in slots) { slots[k].forEach((s, i) => { s.i = i; s.rank = 0; }); [...slots[k]].sort((a, b) => a.o - b.o).forEach((s, i) => { s.rank = i; }); } // sold from the front row back
  }
  function crust(map, nm, clear = 0) { // one shader for raw, rising and baked
    const m = new MeshPhysicalMaterial({ map, roughness: nm ? 1 : .55, normalMap: nm ?? null, roughnessMap: nm ?? null, envMap: env, envMapIntensity: .5, clearcoat: clear, clearcoatRoughness: .3 }); m.userData.lit = { value: new Color(1, 1, 1) };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.lit = m.userData.lit; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float bake; varying float vBake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 lit; varying float vBake;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float l = dot(diffuseColor.rgb, vec3(.3, .55, .15)); vec3 raw = vec3(.90, .74, .47) * (.72 + .5 * l), gold = mix(raw, vec3(.86, .52, .17) * (.5 + 1.1 * l), smoothstep(.15, .65, vBake)); diffuseColor.rgb = mix(gold, diffuseColor.rgb, smoothstep(.45, 1., vBake)); }`)
        .replace('texelRoughness.g', 'texelRoughness.b').replace('#include <normal_fragment_maps>', nm ? 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2. - 1.; mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); mapN.xy *= mix(.35, 1.1, vBake); normal = normalize( tbn * mapN );' : '')
        .replace('#include <opaque_fragment>', `{ float rimw = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight = outgoingLight * lit + diffuseColor.rgb * lit * (.24 + .12 * inverseTransformDirection(normal, viewMatrix).y + .18 * rimw) * vec3(1.05, .86, .68); }\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'crust' + !!nm; return m;
  }
  const mk = (geo, mat, n) => { const g = geo.clone(); g.setAttribute('bake', new InstancedBufferAttribute(new Float32Array(n).fill(1), 1).setUsage(DynamicDrawUsage)); const m = new InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); return m; };
  const shadeM = new MeshBasicMaterial({ map: shadeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), shades = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeM, 260); shades.frustumCulled = false; shades.renderOrder = 1; world.add(shades);
  let shadeSlots = [];
  async function loadFar() {
    const [g, t] = await Promise.all([st.load('/work/models/bakery-pastry.glb'), L.loadAsync('/work/bakery-tex-far.webp')]); t.colorSpace = SRGBColorSpace; t.flipY = false; food.gltf = g.scene; const m = food.farMat = crust(t, null, .1);
    items.forEach((it, i) => { const src = g.scene.getObjectByName('far_' + it.id), src2 = g.scene.getObjectByName('near_' + it.id); for (const o of [src, src2, g.scene.getObjectByName('hero_' + it.id)]) food.geo[o.name] = bakeGeo(o); const gg = food.geo['far_' + it.id].clone(), uv = gg.attributes.uv, a = new Float32Array(uv.count * 2), k = ['croissant', 'bun', 'cruller', 'kringle', 'cookie', 'pie', 'roll', 'loaf'].indexOf(it.id); for (let j = 0; j < uv.count; j++) { a[j * 2] = (k % 4 + clamp(uv.getX(j), .01, .99)) / 4; a[j * 2 + 1] = ((k / 4 | 0) + clamp(uv.getY(j), .01, .99)) / 2; } gg.setAttribute('uv', new BufferAttribute(a, 2)); food.geo['far_' + it.id] = gg; });
    dress('far');
  }
  function bakeGeo(o) { const g = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), Nn = new Float32Array(p.count * 3), Uv = new Float32Array(p.count * 2), v = new Vector3(); o.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(n, i).normalize().toArray(Nn, i * 3); Uv[i * 2] = g.attributes.uv.getX(i); Uv[i * 2 + 1] = g.attributes.uv.getY(i); } const r = new BufferGeometry(); r.setAttribute('position', new BufferAttribute(P, 3)); r.setAttribute('normal', new BufferAttribute(Nn, 3)); r.setAttribute('uv', new BufferAttribute(Uv, 2)); r.setIndex(g.index); return r; }
  let nearTask; const near = () => (nearTask ??= (async () => {
    await Promise.all(items.map(async (it) => { const [t, n] = await Promise.all([L.loadAsync(`/work/bakery-tex-p-${it.id}.webp`), L.loadAsync(`/work/bakery-tex-pn-${it.id}.webp`)]); t.colorSpace = SRGBColorSpace; for (const x of [t, n]) { x.flipY = false; x.wrapS = 1000; x.anisotropy = 8; } food.mats[it.id] = crust(t, n, { cruller: .5, kringle: .15, croissant: .22, pie: .2 }[it.id] ?? 0); renderer.initTexture(t); renderer.initTexture(n); }));
    dress('near'); on.near?.();
  })());
  function dress(lv) { // one set for the overview, one for standing in front of it; only one is ever drawn
    const set = food.sets[lv] = {}, far = lv === 'far';
    for (const it of items) for (const k of ['', 'oven_']) { const m = set[k + it.id] = mk(food.geo[`${lv}_${it.id}`], far || k ? cloneMat(far ? food.farMat : food.mats[it.id], lv + k + it.id) : food.mats[it.id], k ? 24 : slots[it.id].length); m.userData.id = it.id; if (k) m.count = 0; world.add(m); }
    if (far || mode.k > .15) use(lv); else for (const k in set) set[k].visible = false; relight();
  }
  function use(lv) { if (food.level === lv || !food.sets[lv]) return; food.level = lv; food.inst = food.sets[lv]; for (const l in food.sets) for (const k in food.sets[l]) food.sets[l][k].visible = l === lv; restock(true); bakeDecks(); relight(); }
  function cloneMat(m, id) { const c = crust(m.map, m.normalMap, m.clearcoat); food.mats['x_' + id] = c; return c; }
  const taken = {}; // slot index sets, by item: what the visitor has put in the box
  function restock(now) {
    if (!food.level) return; shadeSlots = [];
    for (const it of items) {
      const m = food.inst[it.id], n = stock(it, S.t), sl = slots[it.id]; let i = 0; const left = sl.length - n;
      for (const s of sl) { const show = s.rank >= left && !taken[it.id]?.has(s.i); s.on = show; const k = show ? s.s : 0; dummy.compose(s.p, q0.setFromEuler(e0.set(...s.r)), one.clone().setScalar(k)); m.setMatrixAt(i, dummy); i++; if (show) shadeSlots.push([s, it.id]); }
      m.instanceMatrix.needsUpdate = true; m.boundingSphere = null;
    }
    const sz = { croissant: [.2, .13], bun: [.125, .125], kringle: [.14, .11], cruller: [.14, .14], cookie: [.12, .12], pie: [.15, .12], roll: [.14, .13], loaf: [.33, .24] }; let i = 0;
    for (const [s, id] of shadeSlots) { if (i >= 260) break; dummy.compose(s.p.clone().add(new Vector3(0, .0012, 0)), q0.setFromEuler(e0.set(0, s.r[1], 0)), new Vector3(sz[id][0] * s.s, 1, sz[id][1] * s.s)); shades.setMatrixAt(i++, dummy); } shades.count = i; shades.instanceMatrix.needsUpdate = true; st.invalidate();
  }
  // ------------------------------------------------ ovens: the plan of the day, or a batch the visitor starts
  const batch = { p: 0, on: false };
  function bakeDecks() {
    if (!food.level) return; const use = {};
    for (let k = 0; k < 3; k++) {
      let id = null, b = 0; const job = ovenPlan.find((o) => o[4] === k && S.t >= o[1] - .12 && S.t < o[2] + .05);
      if (S.ovens > .5) { if (batch.on) { id = ['loaf', 'croissant', 'roll'][k]; b = batch.p; } else if (job) { id = job[3]; b = clamp((S.t - job[1]) / (job[2] - job[1]), 0, 1); } else { id = ['loaf', 'croissant', 'roll'][k]; b = [.85, .95, .9][k]; } }
      if (!id) continue; const [[x0, x1], y0, y1, z] = pts.decks[k], big = id === 'loaf', cols = big ? 5 : 8, rows = big ? 2 : 3; (use[id] ??= []).push([k, b, cols, rows, x0, x1, y0, y1, z]);
    }
    for (const it of items) { const m = food.inst['oven_' + it.id]; let i = 0; for (const [k, b, cols, rows, x0, x1, y0, y1, z] of use[it.id] ?? []) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (i >= 24) break; const w = clamp(b * 1.12 - ((c * 3 + r * 5) % 7) * .018, 0, 1), up = Math.min(1, w / .5), sq = 1 - Math.pow(1 - up, 2); dummy.compose(V(lerp(x0, x1, (c + .5) / cols), lerp(y0, y1, (r + .5) / rows), z), q0.setFromEuler(e0.set(0, it.id === 'loaf' ? 0 : it.id === 'croissant' ? .2 : c * 1.7 + r, 0)), new Vector3(lerp(.86, 1, sq), lerp(.5, 1, sq), lerp(.86, 1, sq))); m.setMatrixAt(i, dummy); m.geometry.attributes.bake.array[i] = w; i++; } m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.bake.needsUpdate = true; }
    st.invalidate();
  }
  // ------------------------------------------------ light state
  const white = new Color('#ffffff'), asphalt = new Color('#5b5b60'), off = new Color();
  function relight() {
    light.set(tints(S)); const d = day(S.t), z = light.zone; far.material.color.set('#26345f').lerp(white, d); road.material.color.set('#090b14').lerp(asphalt, d); for (const [m, e] of shiny) m.envMapIntensity = e * (.16 + .5 * d + .34 * S.lights);
    halos.shop.opacity = S.lights * (.75 - .4 * d); halos.back.opacity = S.lights * (.7 - .4 * d); halos.sign.opacity = S.sign * (.95 - .8 * d);
    const g = (n, r, gr, b, v) => glow[n]?.color.setRGB(r * v, gr * v, b * v); g('lampsA', 1.9, 1.75, 1.5, .18 + S.lights); g('lampsB', 1.9, 1.8, 1.6, .18 + S.lights); g('caseLight', 1.8, 1.7, 1.5, .2 + S.lights); g('ovenLamp', 2.4, 1.3, .5, .05 + S.ovens); g('lampStreet', 2, 1.6, 1.1, .3 + S.sign * (1 - d)); if (glow.neon) glow.neon.color.setRGB(lerp(.28, 2.3, S.sign), lerp(.12, .42, S.sign), lerp(.12, .16, S.sign));
    ovenLit.copy(lift(z.oven, .9)); const om = (ovenLit.r + ovenLit.g + ovenLit.b) / 3; ovenLit.lerp(off.setRGB(om * 1.12, om, om * .82), .7); // the glow is orange, the crust should still read brown
    for (const lv in food.sets) for (const it of items) { food.sets[lv][it.id].material.userData.lit.value.copy(lift(z[zoneOf[it.id]])); food.sets[lv]['oven_' + it.id].material.userData.lit.value.copy(ovenLit); }
    for (const k in mats) if (k.startsWith('hot')) mats[k].color.set('#3d3833').lerp(off.set('#c08a5a'), S.ovens); // cold stone is grey
    dark.material.opacity = 1 - S.ovens; dark.visible = S.ovens < .99 && !!parts.roomBack; board.color.copy(lift(z.wall, 1.15)); boxLit.copy(lift(z.box)); heroLit.copy(lift(z.box, 1.05)); if (photo.solo) heroLit.multiply(warm); mixDirty = true; st.invalidate();
  }
  const lift = (c, k = 1) => off.copy(c).multiplyScalar(k / Math.PI), boxLit = new Color(), heroLit = new Color(), ovenLit = new Color(); let mixDirty = true;
  // ------------------------------------------------ camera
  const orb = { az: -.50, pitch: .80, tall: 13.6, fov: 24, x: 6.7, y: 3.6, z: .4, sx: 0, sy: 0 }, home = {}, eye = { p: V(...views.shop.p), q: new Quaternion(), f: 50, yaw: 0, pit: 0 }, mode = { view: 'overview', at: 'shop', k: 0, busy: false };
  let W = 1, H = 1, drag = { yaw: 0, pit: 0, y: 0, p: 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const lens = (tall) => ({ tall, fov: 2 * Math.atan(tall / 2 / 35.2847) * 180 / Math.PI }); // same place in every window, only the lens differs, so one picture fits them all
  function fit() { const p = phone(), a = W / H; Object.assign(home, { overview: { az: -.50, pitch: .78, ...lens(p ? Math.max(15.5, 19.5 / a) : Math.max(14.7, 24 / a)), x: 6.9, y: 3.35, z: .5, sx: p || W <= 900 ? 0 : .15, sy: p ? -.005 : .035 }, plan: { az: 0, pitch: Math.PI / 2 - .0005, fov: 7, tall: p ? Math.max(15, 17.5 / a) : Math.max(15.4, 18 / a), x: 6.5, y: 4.0, z: 0, sx: p || W <= 900 ? 0 : .05, sy: p ? -.02 : 0 } }); }
  let tilt = 1; const oP = new Vector3(), oQ = new Quaternion(), mm = new Matrix4(), up = new Vector3(0, 1, 0), tgt = new Vector3(), qa = new Quaternion(), ax = new Vector3(1, 0, 0);
  function orbit() { const d = orb.tall / 2 / Math.tan(orb.fov * Math.PI / 360), az = orb.az + drag.yaw + ptr.x * -.05 * (orb.fov / 24) * tilt, pi = clamp(orb.pitch + drag.pit + ptr.y * .03 * tilt, .22, Math.PI / 2 - .0005); tgt.copy(V(orb.x, orb.y, orb.z)); oP.set(tgt.x + Math.sin(az) * Math.cos(pi) * d, tgt.y + Math.sin(pi) * d, tgt.z + Math.cos(az) * Math.cos(pi) * d); up.set(-Math.sin(az) * Math.sin(pi), Math.cos(pi), -Math.cos(az) * Math.sin(pi)); mm.lookAt(oP, tgt, up); oQ.setFromRotationMatrix(mm); return d; }
  const look = (p, l, q) => { up.set(0, 1, 0); mm.lookAt(p, l, up); return q.setFromRotationMatrix(mm); };
  const wide = (f) => { const a = W / H; return a > 1.25 ? f : Math.min(74, 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, 1.25 / a)) * 180 / Math.PI); };
  function pose() {
    const d = orbit(), k = mode.k; let sx = orb.sx, sy = orb.sy;
    if (k <= 0) { camera.position.copy(oP); camera.quaternion.copy(oQ); camera.fov = orb.fov; camera.near = Math.max(.5, d - 26); camera.far = d + 40; }
    else {
      qa.setFromAxisAngle(ax, eye.pit + ptr.y * -.025); const q = eye.q.clone(); q.premultiply(new Quaternion().setFromAxisAngle(up.set(0, 1, 0), eye.yaw + ptr.x * -.05)); q.multiply(qa);
      const e = k; camera.position.lerpVectors(oP, eye.p, e); if (k < 1) { camera.position.y = lerp(oP.y, eye.p.y, 1 - Math.pow(1 - e, .9)); } camera.quaternion.slerpQuaternions(oQ, q, Math.min(1, e * 1.02)); camera.fov = lerp(orb.fov, wide(eye.f), e * e); camera.near = lerp(Math.max(.5, d - 26), .06, Math.min(1, e * 1.4)); camera.far = 60 + d; sx *= 1 - k; sy *= 1 - k; const ps = panel.k * k; sx = lerp(sx, phone() ? 0 : -.13, ps); sy = lerp(sy, phone() ? -.17 : 0, ps);
    }
    camera.setViewOffset(W, H, -sx * W, -sy * H, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  const panel = { k: 0 };
  st.onResize((w, h) => { W = w; H = h; fit(); if (!mode.busy) Object.assign(orb, home[mode.view === 'walk' ? 'overview' : mode.view]); pose(); });
  // walls between you and the rooms sink out of the way as you turn
  const sink = { wallW: 0, wallE: 0, wallN: 0 };
  function walls(dt) { let mv = false; const az = orb.az + drag.yaw, on = mode.k < .5 && mode.view === 'overview', w = { wallW: Math.sin(-az) > .62, wallE: Math.sin(az) > .62, wallN: Math.cos(az) < -.35 }; for (const k in sink) { const t = on && w[k] ? 1 : 0, v = damp(sink[k], t, 7, dt); if (Math.abs(v - sink[k]) > .0004) mv = true; else if (sink[k] !== t && Math.abs(sink[k] - t) < .01) sink[k] = t; sink[k] = Math.abs(v - t) < .002 ? t : v; const y = -sink[k] * 1.82; if (parts[k]) parts[k].position.y = y; if (k === 'wallW' && parts.posterW) parts.posterW.position.y = parts.posterW.userData.home.y + y; } return mv; }
  // ------------------------------------------------ paths
  function route(a, b) { const adj = {}; for (const [p, q] of links) { (adj[p] ??= []).push(q); (adj[q] ??= []).push(p); } const prev = { [a]: null }, qs = [a]; while (qs.length) { const n = qs.shift(); if (n === b) break; for (const m of adj[n]) if (!(m in prev)) { prev[m] = n; qs.push(m); } } const out = []; for (let n = b; n; n = prev[n]) out.unshift(n); return out; }
  let flight = null;
  function stop() { flight?.kill(); flight = null; }
  const setEye = (id) => { const v = views[id]; eye.p.copy(V(...v.p)); look(eye.p, V(...v.l), eye.q); eye.f = v.f; eye.yaw = eye.pit = 0; };
  function walkTo(id, from) {
    const names = route(from, id), P = [eye.p.clone(), ...names.slice(1).map((n) => V(...nodes[n], n === id ? views[id].p[2] : 1.56))]; P[P.length - 1] = V(...views[id].p);
    const seg = P.slice(1).map((p, i) => p.distanceTo(P[i])), len = seg.reduce((x, y) => x + y, 0) || 1e-3; const at = (s, out) => { let d = clamp(s, 0, 1) * len, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const f = seg[i] ? d / seg[i] : 1; return out.lerpVectors(P[i], P[i + 1], clamp(f, 0, 1)); };
    const smooth = (s, out) => { out.set(0, 0, 0); let w = 0; const r = Math.min(.5, .55 / len); for (let i = -3; i <= 3; i++) { const k = 4 - Math.abs(i); at(s + clamp(i / 3 * r, -s, 1 - s), tmp); out.addScaledVector(tmp, k); w += k; } return out.multiplyScalar(1 / w); };
    const q1 = eye.q.clone().premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), eye.yaw)), q2 = look(V(...views[id].p), V(...views[id].l), new Quaternion()), f1 = eye.f, f2 = views[id].f, pit0 = eye.pit, qm = new Quaternion(), ahead = new Vector3(), s = { k: 0 }; eye.q.copy(q1); eye.yaw = 0;
    return gsap.to(s, { k: 1, duration: clamp(.95 + len * .115, 1.2, 2.3), ease: 'sine.inOut', onUpdate() { const k = s.k; smooth(k, eye.p); smooth(Math.min(1, k + .9 / len), ahead); const go = Math.min(1, len / 4) * Math.sin(Math.PI * k) ** 1.2 * .72; eye.q.slerpQuaternions(q1, q2, k * k * (3 - 2 * k)); if (go > .01 && ahead.distanceToSquared(eye.p) > .02) { ahead.y = eye.p.y - .1; look(eye.p, ahead, qm); eye.q.slerp(qm, go); } eye.f = lerp(f1, f2, k); eye.pit = pit0 * (1 - k); st.invalidate(); } });
  }
  const tmp = new Vector3();
  function show() { // only what this view can see
    const w = mode.k > .55, v = (n, b) => { if (parts[n]) parts[n].visible = b; }, a = mode.at, indoor = w && a !== 'street'; far.visible = mode.k > .97; use(mode.k > .15 && food.sets.near ? 'near' : 'far'); v('ceil', w && a !== 'street' ? true : mode.k > .75); v('street', true); const calm = w && !mode.busy; v('roomSide', !calm || ['proof', 'flour', 'bench', 'ovens', 'street'].includes(a)); v('glassB', parts.roomSide?.visible); v('out', !calm || !['proof', 'case', 'ovens', 'bench'].includes(a)); plan.visible = plan.material.opacity > .01;
  }
  async function go(view, at, { instant = reduced } = {}) {
    const from = { view: mode.view, at: mode.at, k: mode.k }; stop(); mode.view = view; if (at) mode.at = at; mode.busy = true; on.move?.(true); show();
    if (view === 'walk') { photo.want(at); if (at === 'case' || at === 'shop') photo.want('case'); }
    if (view === 'walk') near().catch(() => {}).then(() => light.high()).catch(() => {});
    const tl = flight = gsap.timeline({ onUpdate: st.invalidate, onComplete() { mode.busy = false; show(); on.move?.(false); st.invalidate(); } }), D = instant ? 0 : 1;
    if (view === 'walk') {
      if (from.k > .98 && !instant) tl.add(walkTo(at, from.at), 0); else { setEye(at); tl.to(mode, { k: 1, duration: 1.8 * D, ease: 'power2.inOut', onUpdate: show }, 0); }
    } else { fit(); const h = home[view]; const az = ((orb.az + drag.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; orb.az = az; orb.pitch = clamp(orb.pitch + drag.pit, .2, 1.57); drag.yaw = drag.pit = drag.y = drag.p = wantY = 0; tl.to(mode, { k: 0, duration: (from.k ? 1.6 : 0) * D, ease: 'power2.inOut', onUpdate: show }, 0).to(orb, { ...h, duration: 1.5 * D, ease: 'power2.inOut' }, 0); }
    tl.to(plan.material, { opacity: view === 'plan' ? .0 : 0, duration: .3 * D }, 0); tl.to(panel, { k: view === 'walk' && at === 'case' ? 1 : 0, duration: 1.1 * D, ease: 'power2.inOut' }, 0); if (instant) { tl.progress(1); pose(); }
  }
  // ------------------------------------------------ the box
  const box = await import('./box.js').then((m) => m.createBox({ V, food, env, crust, boxLit, heroLit, slots, taken, restock, invalidate: st.invalidate, near })); scene.add(box.group);
  // ------------------------------------------------ pictures
  const photo = makePhotos({ scene, renderer, invalidate: st.invalidate, V, views, small, keep: [box.group] });
  function pictured() { // the picture for exactly this moment, if there is one
    if (!built || mode.busy || Math.abs(S.t - 7.3333) > .045 || S.awning > .01 || S.mixer > .01 || S.door > .01 || S.sign < .99 || S.steam > .01 || S.od0 + S.od1 + S.od2 > .01) return '';
    if (mode.view === 'overview') { tilt = photo.has('overview') ? 0 : 1; const e = .0035, [a, b] = photo.turn.range, y = drag.yaw; return mode.k === 0 && y > a - e && y < b + e && Math.abs(orb.az + .5) < e && Math.abs(orb.pitch - .78) < e ? 'overview' : ''; }
    return mode.view === 'walk' && mode.k > .999 && !(mode.at === 'ovens' && batch.on && batch.p < 1) ? mode.at : '';
  }
  const warm = new Color(1, .87, .80); let built = false; const gone = () => { const o = []; if (mode.view === 'walk') for (const id in taken) for (const i of taken[id]) o.push([id, slots[id][i]]); return o; };
  // ------------------------------------------------ frame
  const mv = { bowl: 0, door: 0, steam: 0 };
  st.onFrame((dt, t) => {
    tilt = 1; const pic = pictured(); let moving = mode.busy; const ps = [ptr.x, ptr.y]; ptr.x = damp(ptr.x, ptr.tx, 5, dt); ptr.y = damp(ptr.y, ptr.ty, 5, dt); if (Math.abs(ptr.x - ps[0]) + Math.abs(ptr.y - ps[1]) > .0004) moving = true;
    if (mode.k < .5) { const a = drag.yaw, b = drag.pit; drag.yaw = damp(drag.yaw, drag.y, 9, dt); if (Math.abs(drag.yaw - drag.y) < .003) drag.yaw = drag.y; drag.pit = damp(drag.pit, drag.p, 9, dt); if (Math.abs(a - drag.yaw) + Math.abs(b - drag.pit) > .0003) moving = true; } else { const a = eye.yaw, b = eye.pit; if (!mode.busy) { eye.yaw = damp(eye.yaw, look2.y, 10, dt); eye.pit = damp(eye.pit, look2.p, 10, dt); } photo.limit(look2, camera.fov, W / H, phone() ? 0 : .13 * panel.k, phone() ? .17 * panel.k : 0, Math.abs(Math.asin(2 * (camera.quaternion.w * camera.quaternion.x - camera.quaternion.y * camera.quaternion.z)))); if (Math.abs(a - eye.yaw) + Math.abs(b - eye.pit) > .0002) moving = true; }
    if (walls(dt)) moving = true;
    if (S.mixer > .01 && !reduced) { mv.bowl += dt * S.mixer; if (parts.mixBowl) { parts.mixBowl.rotation.y = mv.bowl * 1.7; parts.mixHook.rotation.y = -mv.bowl * 7.5; } moving = true; }
    if (parts.awning) { const a = S.awning; parts.awning.scale.set(1, lerp(.14, 1, a), lerp(.09, 1, a)); }
    if (parts.door) parts.door.rotation.y = S.door * 1.45; for (let k = 0; k < 3; k++) if (parts['odoor' + k]) parts['odoor' + k].rotation.x = -(S['od' + k] ?? 0) * 1.35;
    if (S.steam > .01 && !reduced) { mv.steam += dt; steam.forEach((s, i) => { const p = (mv.steam * .34 + s.userData.p) % 1, k = i % 3; s.position.copy(V(3.7 + ((i * 37) % 14) / 9, 7.6 - p * .22, pts.decks[k][3] + .42 + p * .95)); s.scale.setScalar(.18 + p * .62); s.material.opacity = S.steam * .34 * Math.sin(Math.PI * p); }); moving = true; } else for (const s of steam) s.material.opacity = 0;
    if (box.tick(dt)) moving = true; if (mixDirty) { light.mix(); mixDirty = false; } pose(); if (photo.step(dt, pic, S.lights, S.ovens, gone(), reduced, drag.yaw, orb, W, H)) moving = true; if (box.over(photo.solo)) relight(); on.frame?.(); return moving;
  });
  const look2 = { y: 0, p: 0 };
  // ------------------------------------------------ pointer
  const ray = new Raycaster(), nd = new Vector2(); let down = null;
  function pick(e) { if (mode.k < .9 || food.level !== 'near') return null; const r = canvas.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(nd, camera); const list = items.map((i) => food.inst[i.id]); for (const m of list) m.boundingSphere ??= null; const h = ray.intersectObjects([...list, ...box.hits()], false)[0]; if (!h || h.distance > 4.5) return null; return h.object.userData.box ? { box: h.object.userData.box } : { id: h.object.userData.id, slot: h.instanceId, p: h.point }; }
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, a: mode.k > .5 ? look2.y : drag.y, b: mode.k > .5 ? look2.p : drag.p, id: e.pointerId, moved: false }; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !down) { if (mode.view === 'overview' && built && !navigator.connection?.saveData) reachTurns(); ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; const h = pick(e); canvas.style.cursor = h ? 'pointer' : 'grab'; on.hover?.(h); st.invalidate(); }
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; try { canvas.setPointerCapture(down.id); } catch { /* synthetic */ } canvas.style.cursor = 'grabbing'; on.hover?.(null); } if (!down.moved) return; const touch = e.pointerType !== 'mouse';
    if (mode.k > .5) { if (mode.busy) return; look2.y = down.a + dx * .0032; if (!touch) look2.p = clamp(down.b + dy * .0026, -.55, .55); } else if (mode.view === 'overview') { wantY = down.a - dx * .0046; reachTurns(); drag.y = clamp(wantY, ...limits()); } st.invalidate();
  });
  // the building turns through rendered pictures; they are fetched when a mouse first moves over it, and a drag that began before they came catches up
  let wantY = 0; const limits = () => ((photo.solo || photo.mesh.visible) && !photo.turn.failed ? photo.turn.range : [-MAX, MAX]), snap = (v) => clamp(Math.round(v / STEP) * STEP, -MAX, MAX), reachTurns = () => photo.turn.reach(() => { if (mode.view === 'overview') drag.y = clamp(down?.moved ? wantY : snap(wantY), ...limits()); st.invalidate(); });
  const settle = () => { if (mode.view !== 'overview' || mode.busy) return; wantY = snap(wantY); drag.y = clamp(wantY, ...limits()); st.invalidate(); }; // come to rest on a rendered angle
  const lift_ = (e) => { if (!down) return; const m = down.moved; down = null; if (m) settle(); canvas.style.cursor = 'grab'; if (!m && e.type === 'pointerup') { const h = pick(e); if (h) on.pick?.(h); } }; canvas.addEventListener('pointerup', lift_); canvas.addEventListener('pointercancel', lift_); canvas.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; on.hover?.(null); st.invalidate(); });
  const turn = (d) => { if (mode.k > .5) look2.y -= d * .4; else { wantY = snap(drag.y - d * STEP * 2); reachTurns(); drag.y = clamp(wantY, ...limits()); } st.invalidate(); };
  // ------------------------------------------------ loading, in the order you would build it
  const pv = new Vector3(), project = (x, y, z) => { pv.copy(V(x, y, z)).project(camera); return { x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H, ok: pv.z < 1 && pv.z > -1 }; };
  async function build() {
    fit(); Object.assign(orb, home.overview); await st.start(); pose(); st.invalidate(); on.step?.('plan');
    await Promise.all([light.low('Struct'), part('shell', 'Struct')]); relight(); light.mix(); mixDirty = false; const rise = ['wallS', 'wallN', 'wallW', 'wallE', 'partA', 'partB', 'partC', 'beams'].map((n) => parts[n]).filter(Boolean); parts.ceil.visible = false;
    if (!reduced) { for (const w of rise) w.scale.y = .002; parts.beams.visible = false; } await renderer.compileAsync(scene, camera); st.invalidate(); on.step?.('walls');
    const run = !reduced && mode.view !== 'walk'; if (run) gsap.timeline({ onUpdate: st.invalidate }).to(rise.slice(0, 7).map((w) => w.scale), { y: 1, duration: .9, stagger: .07, ease: 'power3.out' }).call(() => { parts.beams.visible = true; parts.beams.scale.y = 1; }).to(plan.material, { opacity: 0, duration: .5 }, .3); else { for (const w of rise) w.scale.y = 1; parts.beams.visible = true; plan.material.opacity = 0; }
    const drop = (n, d = 0) => { const o = parts[n]; if (!o || !run) return; const y = o.userData.home.y; gsap.fromTo(o.position, { y: y + .9 }, { y, duration: .75, delay: d, ease: 'power3.out', onUpdate: st.invalidate }); };
    const lit = light.low('Stuff'), jobs = [part('front', 'Stuff').then(async () => { await lit; relight(); await renderer.compileAsync(scene, camera); { const g = new PlaneGeometry(1.5, .84), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) / 2, .28 * (1 - uv.getY(i))); board.map = maps.print.map; board.needsUpdate = true; const m = new Mesh(g, board); m.position.copy(V(3.05, 4.62, 1.78)).sub(parts.roomFront.position); parts.roomFront.add(m); } ['roomFront', 'lampsA', 'caseLight', 'glassF'].forEach((n) => drop(n)); await loadFar(); on.step?.('shop'); }), part('back', 'Stuff').then(async () => { await lit; relight(); ['roomBack', 'lampsB', 'mixBowl', 'mixHook', 'ovenIn', 'ovenLamp', 'odoor0', 'odoor1', 'odoor2'].forEach((n) => drop(n, .15)); ['roomSide', 'glassB'].forEach((n) => drop(n, .35)); on.step?.('bakehouse'); }), part('street', 'Stuff').then(async () => { await lit; relight(); on.step?.('street'); })];
    await Promise.all(jobs); relight(); show(); built = true; if (mode.view === 'overview') photo.want('overview'); st.invalidate(); on.step?.('ready');
  }
  return { photo, wantLights: () => photo.want(mode.view === 'walk' ? mode.at : 'overview', true), st, build, go, relight, restock, bakeDecks, batch, project, turn, mode, box, near, light, resetLook: () => { look2.y = look2.p = 0; }, invalidate: st.invalidate, parts, camera, food };
}
