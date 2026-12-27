// The terminal yard. Ten doors, ten trailers, one name; the last three trucks back in to finish it.
import { BufferAttribute, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PlaneGeometry, Quaternion, SRGBColorSpace, SphereGeometry, Vector3 } from 'three';
import { createStage, reduced, small } from '../stage3d.js';
import { loadPictures } from './photo.js';
import { t as tt } from '../lang.js';

const { clamp, degToRad, lerp } = MathUtils, P = 3.73, UP = new Vector3(0, 1, 0), KING = 10.2, REAR = 0.32;
const X = (i) => (i - 4.5) * P, NAME = 'LOUDERMILE';
const LIVERY = { w: ['#ffffff', '#161d33'], b: ['#1f45c9', '#ffffff'], r: ['#e8472b', '#ffffff'] };
//            trailer, tractor
const FLEET = ['wb', 'w', 'bw', 'wr', 'wb', 'r', 'ww', 'w', 'bb', 'wr'].map((s) => ({ trailer: s[0], cab: s[1] }));
const LATE = [[4, 1], [6, 1], [9, -1]];  // which doors fill last, and which way each truck came from

/** Drive out of the door once with real tractor-trailer kinematics, then play it backwards. */
function route(i, turn) {
  const out = [], ds = 0.05; let px = X(i), pz = REAR + KING, th = 0, ph = 0;
  for (let s = 0; s <= 17.5; s += ds) {
    out.push([px, pz, th, ph]);
    const steer = turn * 0.42 * MathUtils.smoothstep(s, 7, 11);
    th += Math.tan(steer) / 4.12 * ds; ph += Math.sin(th - ph) / 7.85 * ds; px += Math.sin(th) * ds; pz += Math.cos(th) * ds;
  }
  return (d) => { const k = clamp(d / ds, 0, out.length - 1.001), a = Math.floor(k), f = k - a; return out[a].map((v, j) => lerp(v, out[a + 1][j], f)); };
}

function letterTexture(ch, [bg, ink]) {
  const c = document.createElement('canvas'), W = c.width = 384, H = c.height = 1664, g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.font = '900 400px "Overpass Variable"';
  const e = g.measureText('E'), m = g.measureText(ch), round = 'OU'.includes(ch), cap = e.actualBoundingBoxAscent, bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const tw = ch == 'I' ? 106 : 306, th = 1400, sx = tw / bw, sy = th / cap;
  g.translate(W, H); g.rotate(Math.PI);                       // the trailer faces us, so its roof is read from the nose
  g.translate((W - tw) / 2 + m.actualBoundingBoxLeft * sx, (H + th) / 2); g.scale(sx, round ? sy * 0.985 : sy); g.fillText(ch, 0, round ? -2 : 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 16; return t;
}

function groundTexture() {
  const W = 3072, H = 1536, k = W / 60, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  const px = (x) => (x + 30) * k, pz = (z) => (z + 2) * k; let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#fac31c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, q = 40 + r() * 190, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, r() > 0.5 ? 'rgba(255,214,80,.13)' : 'rgba(196,136,0,.10)'); a.addColorStop(1, 'rgba(230,170,0,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, q * 2, q * 2); }
  // concrete joints
  g.strokeStyle = 'rgba(170,112,0,.35)'; g.lineWidth = 2; for (let x = -30; x < 30; x += P * 2) { g.beginPath(); g.moveTo(px(x + P / 2), 0); g.lineTo(px(x + P / 2), H); g.stroke(); } for (let z = 6; z < 28; z += 7.4) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(W, pz(z)); g.stroke(); }
  // rubber left by years of backing in
  for (let i = -3; i < 13; i++) for (let n = 0; n < 5; n++) { const off = (r() - 0.5) * 0.5, bend = (r() - 0.5) * 9; for (const s of [-1, 1]) { g.strokeStyle = `rgba(120,74,0,${0.05 + r() * 0.06})`; g.lineWidth = 0.5 * k; g.beginPath(); g.moveTo(px(X(i) + off + s * 0.95), pz(1.5)); g.bezierCurveTo(px(X(i) + off + s * 0.95), pz(14), px(X(i) + s * 0.95), pz(17), px(X(i) + bend + s * 0.95), pz(27)); g.stroke(); } }
  // paint
  g.fillStyle = '#ffffff'; for (let i = -3; i <= 13; i++) g.fillRect(px(X(i) - P / 2 - 0.07), pz(0.9), 0.14 * k, 15.4 * k);
  for (let x = -30; x < 30; x += 2.7) g.fillRect(px(x), pz(18.35), 1.55 * k, 0.17 * k);
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(250,195,28,${r() * 0.5})`; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t;
}
function signTexture(n) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 112; const g = c.getContext('2d'); g.fillStyle = '#161d33'; g.fillRect(0, 0, 384, 112); g.fillStyle = '#fff'; g.font = '800 74px "Overpass Variable"'; g.textAlign = 'center'; g.fillText('Door ' + n, 192, 82);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t;
}

export default async function yard() {
  const canvas = document.getElementById('yard'), tip = document.getElementById('door');
  const s = await createStage(canvas, { fov: 9, near: 10, far: 400, exposure: 1.02, environment: 0.5, toneMapping: NeutralToneMapping });
  const [gltf, pic] = await Promise.all([s.load('/work/models/logistics.glb'), loadPictures(s.renderer, small).catch((e) => { console.warn('Drawing the yard live:', e.message); return null; }), document.fonts.load('900 100px "Overpass Variable"', NAME), document.fonts.load('800 74px "Overpass Variable"')]);
  // Extra sharpness is for the still picture; while trucks move the yard draws at the screen's own resolution.
  const setRatio = s.renderer.setPixelRatio.bind(s.renderer), native = Math.max(1, Math.min(devicePixelRatio, 2)); let full = native, busy = !reduced, calm = 0;
  s.renderer.setPixelRatio = (r) => { full = r; setRatio(busy ? Math.min(r, native) : r); };
  const src = {}; gltf.scene.traverse((o) => { if (o.name && !(o.name in src)) src[o.name] = o; });
  const prims = (name) => { const l = []; src[name]?.traverse((o) => o.isMesh && l.push(o)); return l; };
  const mats = {}; const mat = (m) => (mats[m.name] ??= (() => {
    const q = m.name == 'paint' ? new MeshPhysicalMaterial({ color: '#fff', roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08, vertexColors: true }) : m.clone(); q.vertexColors = true; q.name = m.name;
    if (m.name == 'glass') { q.roughness = 0.06; q.envMapIntensity = 0.4; } if (m.name == 'chrome') q.envMapIntensity = 1.9; if (m.name == 'lamp') q.emissive = new Color('#8fa0c0'); return q; })());

  // Every repeated part is one instanced draw, whatever the size of the fleet.
  const root = new Group(); s.scene.add(root); src.tractor.updateWorldMatrix(true, true);
  const many = (name, n, tint) => prims(name).map((o) => { const local = o.matrixWorld.clone(), im = new InstancedMesh(o.geometry, mat(o.material), n); im.instanceMatrix.setUsage(DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; if (tint && o.material.name == 'paint') for (let i = 0; i < n; i++) im.setColorAt(i, new Color(tint(i))); root.add(im); return { im, local }; });
  gltf.scene.updateMatrixWorld(true);
  const cabs = FLEET.map((f, i) => i).filter((i) => FLEET[i].cab), tractors = many('tractor', cabs.length, (k) => LIVERY[FLEET[cabs[k]].cab][0]), trailers = many('trailer', 10);
  // coloured trailers get coloured sides too
  trailers.forEach(({ im }) => { if (im.material.name == 'side') for (let i = 0; i < 10; i++) im.setColorAt(i, new Color(LIVERY[FLEET[i].trailer][0])); });
  const roofGeo = prims('trailer_roof')[0]; { const a = roofGeo.geometry.attributes.position, b = roofGeo.geometry.boundingBox ?? (roofGeo.geometry.computeBoundingBox(), roofGeo.geometry.boundingBox), uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { uv[i * 2] = (a.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (a.getZ(i) - b.min.z) / (b.max.z - b.min.z); } roofGeo.geometry.setAttribute('uv', new BufferAttribute(uv, 2)); }
  const roofs = FLEET.map((f, i) => { const o = new Mesh(roofGeo.geometry, pic ? undefined : new MeshStandardMaterial({ map: letterTexture(NAME[i], LIVERY[f.trailer]), roughness: 0.5, vertexColors: true })); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; root.add(o); return o; });
  const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), one = new Vector3(1, 1, 1), tmp = new Matrix4();
  const put = (list, i, x, y, z, ry) => { m4.compose(pos.set(x, y, z), q.setFromAxisAngle(UP, ry), one); for (const { im, local } of list) { im.setMatrixAt(i, tmp.multiplyMatrices(m4, local)); im.instanceMatrix.needsUpdate = true; } };
  const truck = (i, [px, pz, th, ph], y = 0) => {
    const k = cabs.indexOf(i); if (k >= 0) put(tractors, k, px, y, pz, Math.PI + th);
    const tx = px - KING * Math.sin(ph), tz = pz - KING * Math.cos(ph); put(trailers, i, tx, 0, tz, Math.PI + ph); roofs[i].matrix.copy(m4).multiply(roofGeo.matrixWorld); roofs[i].matrixWorldNeedsUpdate = true; pic?.moved(i, tx, tz, ph);
  };

  // building
  const N = 14, bays = many('bay', N), shut = many('shutter', N), tops = many('top', N);
  for (let i = 0; i < N; i++) { const x = X(i - 2); put(bays, i, x, 0, 0, Math.PI); put(tops, i, x, 0, 0, Math.PI); put(shut, i, x, 0, 0, Math.PI); }
  const units = many('unit', 4), sky = many('skylight', 9); [-15.2, -2.2, 6.6, 21].forEach((x, i) => put(units, i, x, 5.47, -10.5 - (i % 2) * 2, i % 2 ? 0 : Math.PI)); for (let i = 0; i < 9; i++) put(sky, i, X(i * 2 - 3.5), 5.47, -4.9, 0);
  if (!pic) for (let i = 0; i < 10; i++) { const o = new Mesh(new PlaneGeometry(1.55, 0.45), new MeshStandardMaterial({ map: signTexture(i + 1), roughness: 0.5 })); o.position.set(X(i) + 0.05, 5.02, 0.06); root.add(o); }
  const lamp = (color, emissive) => (pic ? new MeshBasicMaterial({ color: emissive, toneMapped: false }) : new MeshStandardMaterial({ color, emissive })), go = lamp('#0b3d1c', '#26d65b'), stop = lamp('#4a0d06', '#ff3a1e'), lights = FLEET.map((_, i) => { const o = new Mesh(new SphereGeometry(0.085, 16, 12), stop); o.position.set(X(i) + 1.1, 5.0, 0.13); root.add(o); return o; });

  const ground = new Mesh(new PlaneGeometry(60, 30), pic ? pic.ground : new MeshStandardMaterial({ map: groundTexture(), roughness: 0.93, envMapIntensity: 0.7 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 13); ground.receiveShadow = true; root.add(ground);
  const sun = new DirectionalLight('#fff1d6', 3.7); sun.position.set(-17, 22, 1); sun.target.position.set(0, 0, 4); sun.castShadow = true; sun.shadow.mapSize.set(3072, 1883); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035; sun.shadow.radius = 1.6;
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 19, bottom: -19, near: 2, far: 60 }); s.scene.add(sun, sun.target, new HemisphereLight('#dfeaff', '#f4c64a', 0.55));
  s.renderer.shadowMap.autoUpdate = false; if (pic) sun.castShadow = s.renderer.shadowMap.enabled = false; // the pictures carry their own shadows

  const drive = {}; LATE.forEach(([i, t]) => { drive[i] = route(i, t); }); cabs.forEach((i) => { drive[i] ??= route(i, 0); });
  const pose = FLEET.map((_, i) => ({ d: 0, v: 0, to: 0 }));
  const set = (i) => { const d = pose[i].d; truck(i, drive[i] ? drive[i](d) : [X(i), REAR + KING, 0, 0]); lights[i].material = d > 0.05 ? go : stop; const k = cabs.indexOf(i); s.renderer.shadowMap.needsUpdate = true; return k; };

  if (pic) { FLEET.forEach((_, i) => set(i)); pic.still([bays, tops, shut, units, sky].flat()); pic.trucks(tractors, cabs); pic.trucks(trailers, FLEET.map((_, i) => i)); roofs.forEach(pic.roof); cabs.forEach(pic.cab); }

  // camera
  let W = 1, H = 1, phone = false, mx = 0, my = 0, cx = 0, cy = 0, roll = 0, rollTo = 0; const eye = new Vector3(), look = new Vector3();
  s.onResize((w, h) => { W = w; H = h; phone = w < 760; });
  const camera = () => {
    const width = phone ? 38.6 : Math.min(47.6, 40.6 * Math.max(1, W / 1440)), el = degToRad((phone ? 58 : 55) + cy * 3 - roll * 11), a = cx * 0.055, mpp = width / W, dist = H * mpp / 2 / Math.tan(degToRad(s.camera.fov / 2));
    look.set(0, 3, phone ? 6.5 : W < 1241 ? 6.2 : ((H / 2 - 80) * mpp - 1.49) / 0.819); /* on wide screens the menu always lies on the white roof */ eye.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(dist).add(look);
    s.camera.position.copy(eye); s.camera.near = dist * 0.5; s.camera.far = dist * 1.8; s.camera.lookAt(look); s.camera.updateProjectionMatrix();
  };
  const t0 = { t: reduced ? 9 : 0 }, D = 17; let intro = !reduced;
  if (intro) LATE.forEach(([i]) => { pose[i].d = D; }); FLEET.forEach((_, i) => set(i)); camera();
  s.onFrame((dt) => {
    let live = false;
    if (intro) {
      t0.t += dt; live = true;
      LATE.forEach(([i], k) => { const u = clamp((t0.t - 0.1 - k * 0.34) / 1.75, 0, 1), e = 1 - (1 - u) ** 2.7; pose[i].d = D * (1 - e) ; set(i); });
      if (t0.t > 2.7) { intro = false; LATE.forEach(([i]) => { pose[i].d = 0; set(i); }); }
    } else pose.forEach((p, i) => { const g = p.to - p.d; if (Math.abs(g) < 0.004 && Math.abs(p.v) < 0.01) { if (p.d != p.to) { p.d = p.to; set(i); } return; } p.v += (g * 9 - p.v * 5.6) * dt; p.d = Math.max(0, p.d + p.v * dt); set(i); live = true; });
    const k = Math.min(1, dt * 4); cx += (mx - cx) * k; cy += (my - cy) * k; roll += (rollTo - roll) * Math.min(1, dt * 7);
    if (Math.abs(mx - cx) + Math.abs(my - cy) + Math.abs(rollTo - roll) > 0.002) live = true;
    camera(); if (reduced) return false;
    if (live) { calm = 0; if (!busy) { busy = true; setRatio(Math.min(full, native)); } }
    else if (busy) { calm += dt; if (calm > 0.25) { busy = false; setRatio(full); s.invalidate(); } return true; }
    return live;
  });

  if (!reduced) {
    const hero = canvas.closest('.hero');
    hero.addEventListener('pointermove', (e) => { if (e.pointerType == 'touch') return; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; s.invalidate(); });
    hero.addEventListener('pointerleave', () => { mx = my = 0; s.invalidate(); });
    addEventListener('scroll', () => { rollTo = clamp(scrollY / 600, 0, 1); s.invalidate(); }, { passive: true });
  }
  // Press a truck and it pulls forward to show its door; press again and it backs in.
  const pick = (e) => { const r = canvas.getBoundingClientRect(), v = new Vector3(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).unproject(s.camera).sub(s.camera.position), t = (3 - s.camera.position.y) / v.y, x = s.camera.position.x + v.x * t, z = s.camera.position.z + v.z * t, i = Math.round(x / P + 4.5); return z > -1 && z < 16 && i >= 0 && i < 10 ? i : -1; };
  canvas.addEventListener('pointermove', (e) => { const i = pick(e); canvas.style.cursor = i >= 0 && drive[i] ? 'pointer' : ''; });
  canvas.addEventListener('click', (e) => { const i = pick(e); if (i < 0 || !drive[i] || intro) return; pose.forEach((p, k) => { p.to = k == i && !p.to ? 3.6 : 0; }); if (reduced) { pose.forEach((p, k) => { p.d = p.to; set(k); }); } if (tip) tip.textContent = pose[i].to ? tt(`Door ${i + 1} is open.`, `Porta ${i + 1} është e hapur.`) : tt(`Door ${i + 1} is loading.`, `Porta ${i + 1} po ngarkohet.`); s.invalidate(); });
  // Hand the pictures to the GPU one at a time, so the page keeps scrolling while the yard loads.
  const maps = pic ? [...pic.maps] : []; root.traverse((o) => { if (o.material?.map) maps.push(o.material.map); });
  for (const t of maps) { s.renderer.initTexture(t); await new Promise((r) => setTimeout(r)); }
  await s.start(); let tris = 0; root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1); }); canvas.dataset.tris = tris;
}
