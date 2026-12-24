// The painted shelf, the counter under it, and everything the books do.
import { BoxGeometry, BufferAttribute, CanvasTexture, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, Shape, SRGBColorSpace, TextureLoader, Vector2, Vector3, BackSide, AdditiveBlending, SphereGeometry } from 'three';
import gsap from 'gsap';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, reduced } from '../stage3d.js';
import { BOOKS } from './catalog.js';
import atlas from './atlas.json';
import { Book, Leaf, geo, surface } from './book.js';
import { DIST, VIEW, makePhotos, wear } from './photo.js';

const { clamp, lerp, degToRad } = MathUtils, PI = Math.PI, ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, io = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const DIR = '/work/books-tex/', WALL = '#aeb2dc', COUNTER = -88, UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);

/** A room for the materials to reflect: soft daylight on the left, a long strip that rakes across foil. */
function light(renderer, scene) {
  const room = new Scene(); room.add(new Mesh(new BoxGeometry(40, 24, 40), new MeshBasicMaterial({ color: '#8d8ca6', side: BackSide }))); const pane = (w, h, x, y, z, k, c = '#fff') => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  pane(9, 13, -17, 5, 9, 7, '#fff4e4'); pane(3.2, 18, 9, 3, 18, 7, '#fff1da'); pane(1.4, 18, 3, 2, 19, 5); pane(24, 5, 0, 11.5, 6, 3.2); pane(5, 9, 19, 0, 2, 2, '#dfe4ff'); pane(40, 8, 0, -11.8, 8, 0.5, '#c9b8a8');
  const p = new PMREMGenerator(renderer); scene.environment = p.fromScene(room, 0.012, 0.1, 100, { size: 256 }).texture; p.dispose(); scene.environmentIntensity = 0.62;
}
/** Extrude an outline (z, y) along x: shelf boards, rails and panelling. */
const run = (pts, x0, x1, mat) => { const P = [], V = [], I = []; let u = 0; pts.forEach(([z, y], i) => { if (i) u += Math.hypot(z - pts[i - 1][0], y - pts[i - 1][1]); if (i < pts.length - 1) { const [z2, y2] = pts[i + 1], l = Math.hypot(z2 - z, y2 - y), o = P.length / 3; P.push(x0, y, z, x1, y, z, x0, y2, z2, x1, y2, z2); V.push(x0, u, x1, u, x0, u + l, x1, u + l); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }); const m = new Mesh(geo(P, V, I), mat); m.castShadow = m.receiveShadow = true; return m; };

export async function createShop(canvas, on) {
  const s = await createStage(canvas, { fov: 18, near: 20, far: 420, exposure: 1.0, environment: 0.6, toneMapping: NeutralToneMapping }); const { scene, camera, renderer } = s; light(renderer, scene);
  // native resolution while things move, finer once they rest
  const setRatio = renderer.setPixelRatio.bind(renderer), native = Math.max(1, Math.min(devicePixelRatio, 2)); let full = native, busy = !reduced, calm = 0; renderer.setPixelRatio = (r) => { full = r; setRatio(busy ? Math.min(r, native) : r); };
  const loader = new TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tex = (f, srgb) => loader.loadAsync(DIR + f).then((t) => { if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; return t; });
  const maps = await Promise.all([tex('all.webp', true), tex('all-m.webp')]);

  // ---- joinery, all in one paint
  const paint = surface('paint', { color: WALL, size: [1, 1] }), deep = surface('paint', { color: '#a2a6d2', size: [1, 1] }), low = surface('paint', { color: '#b9bce6', size: [1, 1] }), under = surface('paint', { color: '#8084b4', size: [1, 1] }), X = 130; for (const m of [paint, deep, low, under]) wear(m, true);
  const wall = new Group(); { const P = [], V = [], I = []; const B = 8.6, prof = []; for (let i = -16; i <= 16; i++) { const x = i * B; prof.push([x - 0.34, 0], [x - 0.08, -0.17], [x + 0.08, -0.17], [x + 0.34, 0]); } prof.forEach(([x, z], i) => { if (!i) return; const [a, za] = prof[i - 1], o = P.length / 3; P.push(a, -8, za, x, -8, z, a, 80, za, x, 80, z); V.push(-8, a, -8, x, 80, a, 80, x); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }); const m = new Mesh(geo(P, V, I), deep); m.position.z = -20; m.receiveShadow = true; wall.add(m, run([[-20.1, -7], [-20.1, -130]], -X, X, low)); }
  const lip = (z, y, t) => { const p = [[-20, y], [z - 0.35, y]]; for (let i = 0; i <= 5; i++) { const a = PI / 2 - i / 5 * PI / 2; p.push([z - 0.35 + Math.cos(a) * 0.35, y - 0.35 + Math.sin(a) * 0.35]); } p.push([z, y - t + 0.9]); for (let i = 0; i <= 6; i++) { const a = PI / 2 - i / 6 * PI; p.push([z - 0.15 + Math.cos(a) * 0.38, y - t + 0.5 + Math.sin(a) * 0.38]); } p.push([z - 0.3, y - t], [-20, y - t]); return p; };
  wall.add(run(lip(6.2, 0, 2.8), -X, X, paint), run([[-20, -2.8], [-19, -2.8], [-19, -7.4], [-19.3, -7.8], [-20, -8]], -X, X, paint), run(lip(26, COUNTER, 3.6), -X, X, paint), run([[24, COUNTER - 3.6], [24, COUNTER - 60]], -X, X, under)); for (const m of wall.children) m.material.side = 2; for (const m of wall.children) if (m.material == low || m.material == under) m.receiveShadow = false; scene.add(wall);
  for (const [y, z, h] of [[-7.9, -19.9, 26], [COUNTER - 3.6, 24.1, 16]]) { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(48,40,104,${0.5 * (1 - i / 8) ** 2.2})`); g.fillStyle = q; g.fillRect(0, 0, 4, 64); const m = new Mesh(new PlaneGeometry(X * 2, h), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false })); m.position.set(0, y - h / 2, z); scene.add(m); }
  for (const x of [-52, 52]) { const sh = new Shape(); sh.moveTo(0, 0); sh.lineTo(19, 0); sh.quadraticCurveTo(17, -2.4, 12, -3.2); sh.bezierCurveTo(5, -4.4, 2.4, -7, 1.9, -12.6); sh.lineTo(0, -12.6); const g = new ExtrudeGeometry(sh, { depth: 1.6, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 14 }), m = new Mesh(g, paint); m.rotation.y = -PI / 2; m.position.set(x + 0.8, -2.8, -19.9); m.castShadow = m.receiveShadow = true; scene.add(m); m.name = 'bracket'; }
  scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh && [paint, deep, low, under].includes(o.material)) o.geometry.setAttribute('home', o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld)); });
  // the shop window, lying across the wall
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const add = (x, y, w, h) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, color: '#ffcf96', transparent: true, opacity: 0.2, depthWrite: false, blending: AdditiveBlending })); m.position.set(x, y, -19.6); scene.add(m); }; const g = c.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.setTransform(1, 0.2, -0.42, 1, 175, 10); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(i * 92, 24 + j * 124, 80, 112); const t = new CanvasTexture(c); add(16, 17, 92, 66); add(-14, COUNTER + 24, 84, 60); }
  const fakes = scene.children.filter((o) => o.material?.transparent), fakeA = fakes.map((o) => o.material.opacity); // painted light and shade, not needed under a photograph
  // brass bookends
  const ends = [1, -1].map((q) => { const brass = wear(new MeshStandardMaterial({ color: '#f3cd84', metalness: 1, roughness: 0.24, envMapIntensity: 1.7 })), G = new Group(), add = (g, x, y) => { g.translate(x, y, 0); g.setAttribute('home', g.attributes.position); const m = new Mesh(g, brass); G.userData.mat = brass; m.castShadow = m.receiveShadow = true; G.add(m); }; add(new RoundedBoxGeometry(7.4, 1.5, 7.4, 3, 0.16), q * 3.7, 0.75); add(new RoundedBoxGeometry(1.1, 9.5, 7.4, 3, 0.16), q * 0.55, 4.75); add(new CylinderGeometry(1.5, 1.7, 0.5, 40), q * 4.4, 1.7); add(new SphereGeometry(2.6, 48, 32), q * 4.4, 4.4); scene.add(G); return G; });

  const key = new DirectionalLight('#fff0dc', 2.5); key.castShadow = true; key.shadow.mapSize.set(2048, 1400); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; key.shadow.radius = 5; scene.add(key, key.target, new HemisphereLight('#eef0ff', '#b7a3b4', 0.5));
  const aim = (x, y, z, w, h) => { key.target.position.set(x, y, z); key.position.set(x - 46, y + 62, z + 74); key.target.updateMatrixWorld(); const c = key.shadow.camera; c.left = -w; c.right = w; c.top = h; c.bottom = -h; c.near = 5; c.far = 230; c.updateProjectionMatrix(); };

  // ---- books, each with a soft pool of shade under it
  const pc = document.createElement('canvas'); pc.width = pc.height = 64; { const g = pc.getContext('2d'), im = g.createImageData(64, 64), e = (x) => 1 / (1 + Math.exp(-x * 13)); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) im.data[(y * 64 + x) * 4 + 3] = 255 * e(0.66 - Math.abs(x / 31.5 - 1)) * e(0.66 - Math.abs(y / 31.5 - 1)); g.putImageData(im, 0, 0); } const poolT = new CanvasTexture(pc);
  const books = BOOKS.map((b, i) => { const k = new Book(b, i, atlas, maps); Object.assign(k, { f: 0, p: 1, a: 0, hov: 0, out: (Math.sin(i * 12.9) * 43758.5 % 1) * 0.35, lean0: 0.7 + Math.abs(Math.sin(i * 7.7)) * 0.6, member: true, kept: false, qs: new Quaternion(), ps: new Vector3() }); scene.add(k.group); k.pool = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: poolT, color: '#2a2150', transparent: true, depthWrite: false, opacity: 0.5 })); k.pool.rotation.order = 'YXZ'; k.pool.rotation.x = -PI / 2; k.pool.position.y = 0.03; scene.add(k.pool); return k; });
  const by = Object.fromEntries(books.map((b) => [b.id, b]));

  const st = { pos: 0, to: 0, v: 0, drag: 0, W: 1, H: 1, vw: 80, vh: 51, dist: 161, baseY: 8, phone: false, view: 0, camX: 0, mx: 0, my: 0, cx: 0, cy: 0, enter: reduced ? 1 : 0 }, rd = { b: null, fly: 0, open: 0, turn: [0, 0, 0], side: 0, n: 0, tl: null, leaves: [] };
  const line = () => books.filter((b) => b.member && !b.kept), kept = []; let vis = line(), idle = 0;
  const cur = () => vis[clamp(Math.round(st.to), 0, vis.length - 1)];

  // ---- layout: every book gets a slot as wide as it currently looks, so nothing ever overlaps
  const theta = (f) => lerp(PI / 2, degToRad(st.phone ? 9 : 14), io((f - 0.12) / 0.88));
  const layout = () => {
    const list = books.filter((b) => b.p > 0.001 && b.a < 0.999), swayed = 1 + Math.min(1.2, Math.abs(st.v) * 0.35), at = new Map(vis.map((b, i) => [b, i])); let last = -1; for (const b of list) { const k = at.get(b); b.k = k ?? last + 0.5; if (k !== undefined) last = k; }
    let x = 0, featX = 0, fw = 0; const lean = (b) => { const d = Math.abs(b.k - st.pos); return degToRad(7.5 * b.lean0 * swayed) * Math.exp(-Math.max(0, d - 1) * 1.05) * ss(d) * (1 - ss(b.f * 2)) * (vis.length > 1 ? 1 : 0); };
    list.forEach((b, i) => { b.la = lean(b); b.sg = b.k < st.pos ? 1 : -1; b.slot = ss((b.p - 0.35) / 0.65) * (1 - ss(b.a * 1.6)); b.th = theta(b.f); });
    list.forEach((b, i) => { const n = list[i + b.sg * -1], h = Math.min(b.h, n?.h ?? b.h), g = n && n.sg == b.sg ? Math.max(0, h * (Math.tan(b.la) - Math.tan(n.la))) : h * Math.tan(b.la) * 1; b.gap = g * b.slot; b.wide = (b.t * Math.cos(b.la) * Math.sin(b.th) + b.w * Math.cos(b.th) + 0.06 + 2.6 * ss(b.f)) * b.slot; });
    for (const b of list) { if (b.sg > 0) x += b.gap; b.x0 = x; x += b.wide; if (b.sg < 0) x += b.gap; featX += (b.x0 + b.wide / 2) * b.f; fw += b.f; }
    const L = x, off = -L / 2; featX = fw ? featX / fw + off : 0; ends[0].position.x = lerp(ends[0].position.x || L / 2, L / 2 + 0.25, 1); ends[1].position.x = -L / 2 - 0.25; for (const e of ends) e.position.z = -3.4;
    for (const b of list) {
      const ax = b.sg * b.la, cx = b.x0 + b.wide / 2 + off, half = b.t / 2, z0 = b.out + b.hov * 1.3 - b.w / 2 * Math.sin(b.th), up = ss(1 - b.p); let x1 = cx, y1 = 0; if (b.la > 1e-4) { const px = b.sg > 0 ? b.x0 + off : b.x0 + b.wide + off; x1 = px + b.sg * half * Math.cos(ax); y1 = half * Math.sin(Math.abs(ax)); }
      b.ps.set(x1, y1 + up * 46 + Math.sin(PI * clamp(b.f, 0, 1)) * 0.5, lerp(z0, 1.6, ss(b.f)) + 5.5 * Math.sin(PI * clamp(b.f, 0, 1)) + 7 * Math.sin(PI * ss(1 - b.p) * 0.5)); b.qs.setFromAxisAngle(Z, ax).multiply(q1.setFromAxisAngle(UP, b.th));
    }
    // follow the featured book when the row is wider than the screen
    const free = Math.max(0, L / 2 + 5 - st.vw / 2); st.wantX = st.phone ? featX : clamp(featX, -free, free); return L;
  };
  // how the full row stands with book i in front, seen by the photographer
  const rest = (i) => {
    const keep = { pos: st.pos, v: st.v, phone: st.phone, vw: st.vw, wantX: st.wantX }, was = books.map((b) => [b.f, b.p, b.a, b.hov, b.ps.clone(), b.qs.clone()]), v = vis, e = ends.map((o) => o.position.clone()), one = new Vector3(1, 1, 1);
    vis = books; Object.assign(st, { pos: i, v: 0, phone: false, vw: 86 }); books.forEach((b, k) => { b.f = +(k == i); b.p = 1; b.a = b.hov = 0; }); layout();
    const R = { x: st.wantX, books: books.map((b) => new Matrix4().compose(b.ps, b.qs, one)), ends: ends.map((o) => new Matrix4().setPosition(o.position)) }; R.face = 0.5 + (books[i].ps.x - R.x) / VIEW.shot.w;
    books.forEach((b, k) => { [b.f, b.p, b.a, b.hov] = was[k]; b.ps.copy(was[k][4]); b.qs.copy(was[k][5]); }); ends.forEach((o, k) => o.position.copy(e[k])); vis = v; Object.assign(st, keep); return R;
  };
  const draw = (R, cam, target) => {
    const flip = scene.children.map((o) => [o, o.visible]), put = (o, m) => { const p = [o, o.position.clone(), o.quaternion.clone()]; o.position.setFromMatrixPosition(m); o.quaternion.setFromRotationMatrix(m); o.visible = true; return p; }, sh = renderer.shadowMap.autoUpdate, rt = renderer.getRenderTarget();
    for (const o of scene.children) if (o.isMesh && o.material.transparent) o.visible = false; else if (o.isMesh || o == wall) o.visible = true;
    const back = [...books.map((b, k) => put(b.group, R.books[k])), ...ends.map((o, k) => put(o, R.ends[k]))]; renderer.shadowMap.autoUpdate = false; scene.overrideMaterial = plainM; renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(rt); scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = sh;
    for (const [o, p, q] of back) { o.position.copy(p); o.quaternion.copy(q); } for (const [o, v] of flip) o.visible = v;
  }, plainM = new MeshBasicMaterial({ side: 2 });
  const photos = makePhotos({ renderer, books, ends, rest, draw, invalidate: () => s.invalidate(), reduced, phone: innerWidth < 760 }); photos.joinery = [paint, deep, low, under];
  const solid = [...wall.children, ...scene.children.filter((o) => o.name == 'bracket')];
  const q1 = new Quaternion(), q2 = new Quaternion(), qa = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), m4 = new Matrix4(), fwd = new Vector3(), right = new Vector3(), up = new Vector3();
  // lying on the counter: front cover up, spine to the viewer
  const flat = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0)));
  const pile = () => { let y = COUNTER; const tall = kept.reduce((a, b) => a + b.t, 0), room = st.vh * (st.phone ? 0.24 : 0.5), F = Math.max(1, (tall + 5) / room); st.F = lerp(st.F || F, F, reduced ? 1 : 0.07); kept.forEach((b, i) => { b.py = lerp(b.py ?? y + b.t / 2, y + b.t / 2, 0.16); y += b.t + 0.05; b.yaw = Math.sin(b.i * 5.3 + 1) * 0.1; b.px = Math.sin(b.i * 3.7) * 0.7; }); };
  const counterPose = (b, p, q) => { qa.setFromAxisAngle(UP, b.yaw || 0); q.copy(qa).multiply(flat); p.set(b.h / 2 + (b.px || 0), b.py, 8 - 0 * b.w).sub(v2.set(0, 0, 0)); v2.set(b.h / 2, 0, 0).applyQuaternion(qa); p.set((b.px || 0) + v2.x, b.py, 9 + v2.z); };

  const place = (dt) => {
    const L = layout(); pile(); const px = st.view, F = lerp(1, st.F, px), D = st.dist * F; st.camX += (st.wantX - st.camX) * (st.snap || reduced ? 1 : Math.min(1, dt * 5)); st.snap = 0;
    const counterX = (st.phone ? 0 : st.vw * 0.21) * F, cy = lerp(st.baseY, Math.min(COUNTER + st.vh * (st.phone ? -0.1 : 0.165) * F, -19 - st.vh * F * 0.5), px), cx = lerp(st.camX, counterX, px); v1.set(cx + st.cx * 5 * (1 - rd.fly), cy + lerp(23, 28, px) - st.cy * 3 * (1 - rd.fly), D); camera.position.copy(v1); camera.lookAt(cx, cy, 0); camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, fwd); let settled = true;
    for (const b of books) {
      const g = b.group, shown = b.p > 0.001 || b.a > 0; g.visible = shown; if (!shown) { b.pool.visible = false; continue; }
      g.position.copy(b.ps); g.quaternion.copy(b.qs); let on = 1;
      if (b.a > 0) { const t = io(b.a); counterPose(b, v2.clone(), q2); const p2 = v3; counterPose(b, p2, q2); g.position.lerp(p2, t); g.position.z += Math.sin(PI * t) * 30; g.quaternion.slerp(q2, io((b.a - 0.1) / 0.8)); on = 0; }
      if (rd.b == b && rd.fly > 0) { const t = io(rd.fly), dR = st.readD, gut = b.w / 2 - 0.35, sh = lerp(0, st.phone ? (rd.side > 0 ? gut - st.pl / 2 : gut + st.pl / 2) : gut, ss(rd.open)); v3.copy(camera.position).addScaledVector(fwd, -dR).addScaledVector(right, st.phone ? lerp(0, lerp(gut + st.pl / 2, gut - st.pl / 2, rd.sideA), ss(rd.open)) : sh).addScaledVector(up, -b.h / 2 + st.readUp); q2.copy(camera.quaternion).multiply(qa.setFromAxisAngle(v2.set(1, 0, 0), -0.13)); g.position.lerp(v3, t); g.position.z += Math.sin(PI * t) * 8; g.quaternion.slerp(q2, t); on *= 1 - t; }
      b.shelf = on * (1 - ss(b.f) * 0.75) * b.p; const q = b.pool; q.visible = on > 0.01 && b.p > 0.5; if (q.visible) { q.position.x = b.ps.x; q.position.z = b.ps.z; q.rotation.y = b.th; q.scale.set(b.w * 1.5, b.t * 1.55 + 1.1, 1); q.material.opacity = 0.46 * on * b.p * (1 - photos.wall); } b.own = (1 - ss(b.a * 3)) * (rd.b == b ? 1 - ss(rd.fly * 3) : 1);
      if (b.a > 0.9 && kept[0] == b) { q.visible = true; q.position.set(b.h / 2 - 0 + v3.x * 0, COUNTER + 0.04, 9); q.rotation.y = PI / 2; q.scale.set(b.w * 1.5, b.h * 1.45, 1); q.position.x = v3.x + (b.a > 0.9 ? -b.h / 2 : 0); q.material.opacity = 0.5; } else if (b.a > 0) q.position.y = 0.03; if (b.a == 0) q.position.y = 0.03;
    }
    if (rd.b && rd.fly > 0.5) aim(camera.position.x, camera.position.y + st.readUp, camera.position.z - st.readD, 30, 27); else aim(cx * 0.6, lerp(6, COUNTER + 8, px), -2, (st.phone ? 34 : 56) * lerp(1, 1.25 * st.F, px), 34 * lerp(1, 1.25 * st.F, px));
    scrim.material.opacity = ss(rd.fly * 1.3) * 0.93 + 0.07 * ss(rd.open * 2.5); scrim.visible = rd.fly > 0; fakes.forEach((o, i) => { o.material.opacity = fakeA[i] * (1 - photos.plain); }); const own = photos.plain < 0.5; if (own != st.own) { st.own = own; for (const o of solid) o.castShadow = own; } // a photograph has the shade of the joinery already
    // behind the open book the shop is covered, so it is not drawn at all
    const covered = !!rd.b && rd.fly >= 1 && rd.open > 0.45; for (const o of still) o.visible = !covered; if (covered) for (const b of books) if (b != rd.b) b.group.visible = b.pool.visible = false; if (scrim.visible) { scrim.position.copy(camera.position).addScaledVector(fwd, -st.readD - 24); scrim.quaternion.copy(camera.quaternion); }
    if (rd.b) bend();
  };
  const v3 = new Vector3(); const scC = document.createElement('canvas'); scC.width = scC.height = 256; { const g = scC.getContext('2d'), q = g.createRadialGradient(128, 118, 10, 128, 128, 170); q.addColorStop(0, '#c3c6ea'); q.addColorStop(1, '#8f93c4'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } const scT = new CanvasTexture(scC); scT.colorSpace = SRGBColorSpace; const scrim = new Mesh(new PlaneGeometry(170, 110), new MeshBasicMaterial({ map: scT, transparent: true, toneMapped: false })); scrim.renderOrder = 2; scrim.visible = false; const still = scene.children.filter((o) => (o.isMesh || o.isGroup) && !books.some((b) => b.group == o || b.pool == o)); scene.add(scrim);

  s.onResize((w, h) => { st.W = w; st.H = h; st.phone = w < 760; const tan = Math.tan(degToRad(9)) * 2, vh = st.phone ? Math.max(40, 26.5 / (w / h)) : Math.max(51, 70 / (w / h)); st.vh = vh; st.vw = vh * w / h; st.dist = vh / tan; st.baseY = vh * (st.phone ? 0.102 : 0.158); st.snap = 1; readFit(); if (canvas.dataset.ready !== undefined) queueMicrotask(() => renderer.render(scene, camera)); }); // a resized canvas is empty: fill it before it is shown
  const readFit = () => { const b = rd.b; if (!b) return; const tan = Math.tan(degToRad(9)) * 2, asp = st.W / st.H, need = st.phone ? Math.max(b.h / 0.74, (b.w * 1.03) / asp) : Math.max(b.h / 0.76, (b.w * 2.12) / asp); st.readD = need / tan; st.readUp = need * (st.phone ? 0.035 : 0.035); st.pl = b.w - b.sq - 0.3; };

  // ---- reading
  const bend = () => { const b = rd.b; b.swing(io(rd.open)); if (!rd.leaves.length) return; const o = ss((rd.open - 0.25) / 0.75), z = b.t / 2 - b.bt, x0 = -b.w / 2 + 0.3; if (Math.abs(o - rd.o) > 0.004 || (o != rd.o && (o == 0 || o == 1))) { rd.o = o; b.block.geometry.dispose(); b.block.geometry = b.blockGeo(o); } rd.leaves.forEach((l, i) => { const t = i < 3 ? rd.turn[i] : 0; l.group.visible = rd.open > 0.02; l.bend(t, o, x0, z + (4 - i) * 0.012 + 0.012, 2 * b.bt + 0.14 + i * 0.03, 0); }); rd.join.visible = rd.open > 0.97; };
  const strip = (b, tone) => { const x0 = -b.w / 2 + 0.32, z = b.t / 2 - b.bt + 0.02, x1 = b.hx - 0.75, z1 = b.t / 2 + b.bt + 0.02, y0 = b.sq, y1 = b.h - b.sq, m = new Mesh(geo([x0, y0, z, x0, y1, z, x1, y0, z1, x1, y1, z1], [0, 0, 0, 1, 1, 0, 1, 1], [0, 1, 2, 2, 1, 3]), new MeshStandardMaterial({ color: tone, roughness: 0.9, side: 2 })); m.receiveShadow = true; return m; };
  async function open(b) {
    if (rd.b) return; rd.b = b; rd.n = 0; rd.side = 1; rd.sideA = 1; rd.o = -1; rd.turn = [0, 0, 0]; rd.pages = null; readFit(); on.reading(b, true); const t0 = performance.now(); if (!reduced) rd.tf = gsap.to(rd, { fly: 1, duration: 1.15, ease: 'none', onUpdate: s.invalidate }); await sharp(b); const { setPages } = await import('./print.js'), P = await setPages(b, b.hi?.map.image || null, clamp(st.H * Math.min(2, devicePixelRatio * 1.5) * 0.8, 760, 1480), (t) => renderer.initTexture(t)); if (rd.b != b || rd.closing) { P.sides.flat().concat(P.end).forEach((t) => t?.dispose()); return; } rd.pages = P;
    const L = b.w - b.sq - 0.3, y0 = b.sq, y1 = b.h - b.sq; rd.leaves = P.sides.map(([f, k]) => { const l = new Leaf(L, y0, y1, f, k, P.paper); b.group.add(l.group); return l; });
    const pw = b.w - 0.75 - 0.3, pd = new Mesh(new PlaneGeometry(pw, b.h - 0.62), new MeshStandardMaterial({ map: P.end, roughness: 0.88 })); pd.rotation.y = PI; pd.position.set(b.w / 2 - 0.3 - pw / 2 - b.hx, b.h / 2, b.t / 2 - b.bt - 0.012 - b.hz); pd.receiveShadow = true; b.front.add(pd); rd.paste = pd; rd.join = strip(b, b.end[0]); rd.join.visible = false; b.group.add(rd.join);
    const go = () => { rd.n = 1; on.page(1, P.text[1], 1); };
    if (reduced) { rd.fly = rd.open = 1; rd.turn[0] = 1; go(); s.invalidate(); return; }
    rd.tl = gsap.timeline({ onUpdate: s.invalidate }).to(rd, { open: 1, duration: 1.25, ease: 'none' }, 0).to(rd.turn, { 0: 1, duration: 1.0, ease: 'power1.inOut' }, 0.85).call(go, null, 0.9).delay(Math.max(0, 0.6 - (performance.now() - t0) / 1000));
  }
  const LASTN = 3;
  function page(d) { if (!rd.pages || rd.tl?.isActive() && rd.tl.time() < 0.9) return; if (st.phone && ((d > 0 && rd.side < 0) || (d < 0 && rd.side > 0 && rd.n > 0))) { rd.side = d; gsap.to(rd, { sideA: d > 0 ? 1 : 0, duration: reduced ? 0 : 0.5, ease: 'power2.inOut', onUpdate: s.invalidate }); on.page(rd.n, rd.pages.text[rd.n], rd.side); return; } const n = clamp(rd.n + d, 0, LASTN); if (n == rd.n) return; const i = d > 0 ? rd.n : n; rd.n = n; if (st.phone) { rd.side = d > 0 ? (n == LASTN || n == 1 ? 1 : 1) : 1; if (d > 0 && n > 1) rd.side = -1; gsap.to(rd, { sideA: rd.side > 0 ? 1 : 0, duration: reduced ? 0 : 0.9, ease: 'power2.inOut', onUpdate: s.invalidate }); } gsap.to(rd.turn, { [i]: d > 0 ? 1 : 0, duration: reduced ? 0 : 1.05, ease: 'power1.inOut', overwrite: 'auto', onUpdate: s.invalidate }); on.page(n, rd.pages.text[n], rd.side); s.invalidate(); }
  function close() { const b = rd.b; if (!b || rd.closing) return; rd.closing = true; rd.tl?.kill(); rd.tf?.kill(); on.reading(b, false); const end = () => { rd.leaves.forEach((l) => { b.group.remove(l.group); l.dispose(); }); rd.leaves = []; if (rd.paste) { b.front.remove(rd.paste); rd.paste.geometry.dispose(); rd.paste.material.map.dispose(); rd.paste.material.dispose(); rd.paste = null; } if (rd.join) { b.group.remove(rd.join); rd.join.geometry.dispose(); } b.swing(0); b.block.geometry.dispose(); b.block.geometry = b.blockGeo(0); rd.b = null; rd.closing = false; rd.fly = rd.open = 0; s.invalidate(); };
    if (reduced || !rd.fly) return end(); gsap.timeline({ onUpdate: s.invalidate, onComplete: end }).to(rd.turn, { 0: 0, 1: 0, 2: 0, duration: 0.6, ease: 'power1.inOut', overwrite: true }, 0).to(rd, { open: 0, duration: 0.95, ease: 'none' }, 0.15).to(rd, { fly: 0, duration: 1.0, ease: 'none' }, 0.6); }

  // ---- full-resolution covers, only for the book in front and its neighbours
  const hot = []; const sharp = (b) => (b.want ??= Promise.all([tex(b.id + '.webp', true), tex(b.id + '-m.webp')]).then(([map, mask]) => { renderer.initTexture(map); renderer.initTexture(mask); b.skin({ map, mask }); hot.push(b); const keep = [cur(), rd.b, ...kept]; while (hot.length > 6) { const i = hot.findIndex((q) => !keep.includes(q) && q != b); if (i < 0) break; const [o] = hot.splice(i, 1), t = o.hi; o.skin(null); o.want = null; t?.map.dispose(); t?.mask.dispose(); } s.invalidate(); }).catch(() => { b.want = null; }));
  let timer = 0; const refine = () => { clearTimeout(timer); timer = setTimeout(async () => { const i = Math.round(st.to), b = vis[i]; if (!b) return; if (await photos.want(b.i)) { if (st.touched) for (const q of [vis[i + 1], vis[i - 1]]) if (q && cur() == b) photos.fetch(q.i); return; } await sharp(b); if (st.touched) for (const q of [vis[i + 1], vis[i - 1]]) if (q && cur() == b) await sharp(q); }, reduced ? 0 : 160); };

  // ---- moving along the row
  const say = () => { const b = cur(); on.feature(b, b ? vis.indexOf(b) : -1, vis.length); refine(); s.invalidate(); };
  const go = (i, quiet) => { st.touched = true; const n = clamp(i, 0, vis.length - 1); if (n == st.to && !quiet) return; st.to = n; if (reduced) st.pos = n; say(); };
  const relist = (keep) => { const b = keep ?? cur(); vis = line(); let i = vis.indexOf(b); if (i < 0) i = clamp(vis.findIndex((q) => q.i > (b?.i ?? 0)), 0, vis.length - 1); if (i < 0) i = 0; st.pos = st.to = i; say(); };
  s.onFrame((dt) => {
    let move = false; const near = (a, b, e = 0.0008) => Math.abs(a - b) < e; const k = reduced ? 1 : 1 - Math.exp(-dt * 7.5);
    if (!st.held) { const g = st.to - st.pos, step = clamp(g * 6.5, -7.5, 7.5) * dt; st.v = lerp(st.v, step / Math.max(dt, 1e-3), 0.2); st.pos = reduced || near(st.pos, st.to) ? st.to : st.pos + step; if (!near(st.pos, st.to) || Math.abs(st.v) > 0.02) move = true; else st.v = 0; } else move = true;
    vis.forEach((b, i) => { b.tf = clamp(1 - Math.abs(i - st.pos), 0, 1) * ss(st.enter * 1.5 - 0.5); }); for (const b of books) { const f = b.member && !b.kept ? b.tf ?? 0 : 0; if (!near(b.f, f)) { b.f += (f - b.f) * (reduced ? 1 : 1 - Math.exp(-dt * 11)); move = true; } else b.f = f; const h = b == st.hover && b.f < 0.2 ? 1 : 0; if (!near(b.hov, h, 0.01)) { b.hov += (h - b.hov) * k; move = true; } else b.hov = h; }
    for (const [a, b] of [['cx', 'mx'], ['cy', 'my']]) if (!near(st[a], st[b], 0.002)) { st[a] += (st[b] - st[a]) * Math.min(1, dt * 3.5); move = true; }
    if (Math.abs(st.wantX - st.camX) > 0.02) move = true; if (gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive())) move = true; for (const b of kept) if (b.py !== undefined && b.a > 0 && Math.abs(b.py - (b.pyL ?? 0)) > 0.002) { b.pyL = b.py; move = true; }
    photos.px = renderer.domElement.width / st.vw; if (photos.step(dt, books.every((b) => b.p == 1 && b.a == 0))) move = true;
    place(dt); idle = move ? 0 : idle + 1; for (const b of books) { const v = b.shelf ?? 1; if (b.sv != v) { b.sv = v; b.shelf_ = v; b.mat.userData.u.uShelf.value = v; b.plain.userData.u.uShelf.value = v; } } if (reduced) return false; if (move) { calm = 0; if (!busy) { busy = true; setRatio(Math.min(full, native)); } return true; } if (busy) { calm += dt; if (calm > 0.25) { busy = false; setRatio(full); s.invalidate(); } return true; } return false;
  });

  // ---- hands
  const ray = new Raycaster(), pt = new Vector2(), pick = (e) => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, camera); return ray.intersectObjects(books.filter((b) => b.p > 0.5).map((b) => b.hit), false)[0]?.object.userData.book || null; };
  let P = null; const unit = () => st.W / st.vw * 5.2;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; P = { x: e.clientX, y: e.clientY, t: performance.now(), pos: st.pos, moved: false, lx: e.clientX, vx: 0, id: e.pointerId }; });
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); if (e.pointerType != 'touch' && !reduced) { st.mx = (e.clientX - r.left) / r.width * 2 - 1; st.my = (e.clientY - r.top) / r.height * 2 - 1; }
    if (!P) { if (e.pointerType != 'touch' && !st.view && !rd.b) { const b = pick(e); if (b != st.hover) { st.hover = b; canvas.style.cursor = b ? 'pointer' : 'grab'; } } s.invalidate(); return; }
    const dx = e.clientX - P.x; if (!P.moved && Math.abs(dx) > 7) { P.moved = true; canvas.setPointerCapture(P.id); st.hover = null; canvas.style.cursor = 'grabbing'; if (rd.b && rd.pages && !st.phone) { P.leaf = dx < 0 ? (rd.n < LASTN ? rd.n : -1) : rd.n > 0 ? rd.n - 1 : -1; if (P.leaf >= 0) gsap.killTweensOf(rd.turn); } } if (!P.moved) return; P.vx = lerp(P.vx, e.clientX - P.lx, 0.5); P.lx = e.clientX;
    if (rd.b) { if (P.leaf >= 0) { rd.turn[P.leaf] = clamp(dx < 0 ? -dx / (st.W * 0.42) : 1 - dx / (st.W * 0.42), 0, 1); s.invalidate(); } } else if (!st.view) { st.held = true; const was = st.pos; st.pos = clamp(P.pos - dx / unit(), -0.3, vis.length - 0.7); st.v = lerp(st.v, (st.pos - was) * 60, 0.3); const n = clamp(Math.round(st.pos), 0, vis.length - 1); if (n != st.to) { st.to = n; say(); } s.invalidate(); } });
  const up2 = (e) => { if (!P) return; const p = P, dx = e.clientX - p.x; P = null; canvas.style.cursor = ''; if (p.moved) { if (rd.b) { if (p.leaf >= 0) { const fwdd = dx < 0, t = rd.turn[p.leaf], done = fwdd ? t > 0.3 || p.vx < -6 : t < 0.7 || p.vx > 6; gsap.to(rd.turn, { [p.leaf]: fwdd == done ? 1 : 0, duration: 0.55, ease: 'power2.out', onUpdate: s.invalidate }); if (done) { rd.n = fwdd ? p.leaf + 1 : p.leaf; on.page(rd.n, rd.pages.text[rd.n], rd.side); } } else if (st.phone && Math.abs(dx) > 30) page(dx < 0 ? 1 : -1); } else if (st.held) { st.held = false; go(Math.round(st.pos - clamp(p.vx / unit() * 7, -3, 3)), true); } return; }
    if (e.type == 'pointercancel') return; if (rd.b) { const r = canvas.getBoundingClientRect(); page((e.clientX - r.left) / r.width > 0.5 ? 1 : -1); return; } if (st.view) return; const b = pick(e); if (!b) return; if (b == cur()) on.want(b); else go(vis.indexOf(b)); };
  canvas.addEventListener('pointerup', up2); canvas.addEventListener('pointercancel', (e) => { st.held = false; if (P?.moved) go(Math.round(st.pos), true); P = null; }); canvas.addEventListener('pointerleave', () => { st.mx = st.my = 0; st.hover = null; s.invalidate(); });
  let wheel = 0, wt = 0; canvas.addEventListener('wheel', (e) => { const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return; e.preventDefault(); if (st.view) return; wheel += dx; const n = performance.now(); if (Math.abs(wheel) > 60 && n - wt > (rd.b ? 700 : 130)) { rd.b ? page(Math.sign(wheel)) : go(st.to + Math.sign(wheel)); wheel = 0; wt = n; } }, { passive: false });

  const tween = (o, v, d, delay = 0, ease = 'none') => reduced ? (Object.assign(o, v), s.invalidate()) : gsap.to(o, { ...v, duration: d, delay, ease, overwrite: 'auto', onStart: s.invalidate, onUpdate: s.invalidate });
  const api = {
    go, step: (d) => go(Math.round(st.to) + d), page, open, close, get reading() { return rd.b; }, get current() { return cur(); }, get kept() { return kept; },
    show(id) { const b = by[id]; if (!b) return; if (!b.member) api.filter(null); if (!b.kept) go(vis.indexOf(b)); },
    filter(kind) { let n = 0; for (const b of books) { const m = !kind || b.kind == kind; if (m != b.member) { b.member = m; if (!b.kept) tween(b, { p: m ? 1 : 0 }, 0.75, n++ * 0.035, 'power1.inOut'); else b.p = 1; } } relist(); },
    keep(b) { if (b.kept) return; b.kept = true; b.py = undefined; kept.push(b); b.pyL = undefined; tween(b, { a: 1 }, 1.25); relist(b); on.kept(kept); sharp(b); },
    drop(b) { const i = kept.indexOf(b); if (i < 0) return; kept.splice(i, 1); b.kept = false; b.p = b.member ? 1 : 0; tween(b, { a: 0 }, 1.1); relist(b.member ? b : undefined); on.kept(kept); },
    warm() { const b = cur(); if (b) sharp(b); }, counting: () => photos.counter(),
    counter(v) { if (v) photos.counter(); if (v && rd.b) close(); tween(st, { view: v ? 1 : 0 }, 1.35, 0, 'power3.inOut'); },
    enter() { if (reduced) return; gsap.fromTo(st, { enter: 0 }, { enter: 1, duration: 1.3, ease: 'power1.inOut', onUpdate: s.invalidate }); },
    tris() { let n = 0; scene.traverse((o) => { if (o.isMesh && o.visible) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; },
    async start(id) { const i = vis.findIndex((b) => b.id == id); st.pos = st.to = i < 0 ? 8 : i; st.snap = 1; if (reduced) { for (const [k, b] of vis.entries()) b.f = k == st.to ? 1 : 0; if (!await photos.want(cur().i)) await sharp(cur()); } place(0.016); st.snap = 1; await s.start(); canvas.dataset.tris = api.tris(); say(); api.enter();
      // compile what the reader needs while nothing is happening, so opening the first book does not stall
      setTimeout(() => { const d = new Mesh(new PlaneGeometry(0.01, 0.01), new MeshStandardMaterial({ side: 2 })); d.receiveShadow = true; const e = new Mesh(d.geometry, scrim.material.clone()); e.material.opacity = 0; for (const m of [d, e]) { m.frustumCulled = false; m.position.set(0, -12, -19); scene.add(m); } const done = () => { s.invalidate(); setTimeout(() => { scene.remove(d, e); s.invalidate(); }, 250); }; renderer.compileAsync(scene, camera).then(done, done); }, reduced ? 0 : 1600); },
    s, rest, parts: { books, ends, wall },
  };
  return api;
}
