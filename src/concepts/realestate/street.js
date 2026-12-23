import { CanvasTexture, DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PlaneGeometry, SRGBColorSpace, SpriteMaterial, Sprite, Vector3 } from 'three';
import gsap from 'gsap';
import { createStage, reduced, small } from '../stage3d.js';
import { warm } from './warm.js';
import { applySurface, glassMaterial, glowMaterial, lightTexture, u } from './surface.js';

const PX = 28.8; // metres of height the hero shows on a desktop
const VAN = 14.6, SIGN = -17.35;
const FONT = '"Libre Caslon Condensed Variable", serif';

// Lettering is drawn with the page's own typeface.
function sign(w, h, draw, lit = false) {
  const c = document.createElement('canvas'), k = 150; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const m = new Mesh(new PlaneGeometry(w, h), lit ? new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = !lit; return m;
}
const word = (text, size, color, weight = 600) => (g, w, h) => { g.fillStyle = color; g.font = `${weight} ${size}px ${FONT}`; g.fillText(text, w / 2, h / 2 + size * 0.04); };

export async function createStreet(canvas) {
  const s = await createStage(canvas, { fov: 14, near: 20, far: 260, environment: 0.7, toneMapping: NeutralToneMapping, exposure: 1 });
  const { scene, camera, renderer } = s;
  await Promise.all(['600 40px', '500 40px'].map((f) => document.fonts.load(`${f} ${FONT}`, 'Dunmarrow 0123')));
  const [gltf, light, floor] = await Promise.all([s.load('/work/models/realestate.glb'), lightTexture('/work/realestate-tex-light.webp'), lightTexture('/work/realestate-tex-floor.webp')]);
  scene.add(gltf.scene);
  const NAMES = /^(B|C|D|F|Far|Glass|Glow|Ladder|Sign|Boxes|Van|WheelF|WheelR)$/, node = {};
  gltf.scene.traverse((o) => { if (NAMES.test(o.name) && !node[o.name]) node[o.name] = o; });
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return; const p = NAMES.test(o.name) ? o.name : o.parent.name;
    if (p === 'Glass') { o.material = glassMaterial(); o.castShadow = o.receiveShadow = false; o.renderOrder = 2; return; }
    if (p === 'Glow') { o.material = glowMaterial(); o.castShadow = o.receiveShadow = false; return; }
    if (p === 'Far') { o.material = new MeshBasicMaterial({ color: '#E8ADA1', toneMapped: false }); o.castShadow = o.receiveShadow = false; return; }
    o.material = o.material.clone(); applySurface(o.material, { B: light, F: floor }[p]);
    if (o.material.name === 'lamp') { o.material.emissive.set('#FFB84D'); o.material.emissiveIntensity = 0.8; }
    if (o.material.name === 'cream') { o.material.emissive.set('#FFA94A'); o.material.emissiveIntensity = 0.4; }
  });
  // compression leaves its own offset on every node, so moving parts hang from pivots we place ourselves
  const pivot = (x, y, z, ...parts) => { const g = new Group(); g.position.set(x, y, z); scene.add(g); g.updateMatrixWorld(); gltf.scene.updateMatrixWorld(true); parts.forEach((p) => g.attach(p)); return g; };
  const body = pivot(VAN, -0.17, 6.6, node.Van), wheels = [pivot(VAN, 0.33, 6.6, node.WheelR), pivot(VAN + 5.15, 0.33, 6.6, node.WheelF)], post = pivot(SIGN, 0, 2.6, node.Sign), boxes = pivot(12.55, 0, 2.5, node.Boxes);
  // lettering
  const put = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); parent.add(m); return m; };
  put(sign(5.4, 0.72, word('Bread and coffee', 0.62, '#FFD07A')), 1.905, 4.26, 0.232);
  put(sign(1.7, 0.42, word('The Orrin', 0.34, '#FFFFFF', 500)), 9.58, 3.11, 1.812);
  for (const [n, x, y] of [[1908, -28.95, 0], [1912, -24.28, 0], [1918, -19.62, 0], [1922, -10.21, 0], [1924, -5.29, 0], [1936, 14.87, 0], [1938, 19.86, 0]]) if (n > 1908) put(sign(1, 0.5, word(String(n), 0.4, '#35101A', 700), true), x, 3.045 + y, -0.115);
  put(sign(1.62, 1.08, (g, w) => { word('For sale', 0.5, '#FFFFFF')(g, w, 0.84); g.fillStyle = '#FFD07A'; g.font = `500 .25px ${FONT}`; g.fillText('Dunmarrow', w / 2, 0.82); }), 1.15, 2.365, 0.05, post);
  put(sign(4.4, 1.3, word('Moving day', 0.98, '#173F35')), 1.375, 2.2, 1.078, body);

  const sun = new DirectionalLight('#FFD2A2', 4.3); sun.position.set(-43, 27, 33); sun.target.position.set(0, 4, 0); scene.add(sun, sun.target); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 17, bottom: -14, near: 5, far: 110 }); sun.shadow.mapSize.set(small ? 3072 : 4096, small ? 2048 : 3072); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  // halos round the street lamps
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hg = hc.getContext('2d'), gr = hg.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,208,122,.75)'); gr.addColorStop(0.35, 'rgba(255,196,110,.25)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); hg.fillStyle = gr; hg.fillRect(0, 0, 128, 128);
  const halo = new SpriteMaterial({ map: new CanvasTexture(hc), depthWrite: false, transparent: true, toneMapped: false, opacity: 0 });
  for (const x of [-27, -10.9, 5.35, 21.6]) { const q = new Sprite(halo); q.scale.setScalar(3); q.position.set(x, 4.3, 3.9); scene.add(q); }

  // the van brings its own contact shadow
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 96; const sg = sc.getContext('2d'); sg.filter = 'blur(9px)'; sg.fillStyle = 'rgba(7,2,3,.8)'; sg.fillRect(20, 22, 216, 52);
  const under = new Mesh(new PlaneGeometry(9.6, 3.6), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false })); under.rotation.x = -Math.PI / 2; under.position.set(VAN + 2.85, -0.15, 6.65);
  const van = new Group(); scene.add(van); van.add(under, body, ...wheels);
  const st = { van: 0, bob: 0, sign: 0, lift: 0, box: 0, x: 0, el: 8, zoom: 1 }, ptr = { x: 0, y: 0, sx: 0, sy: 0 }, pan = { x: 0, v: 0, on: false };
  let W = 1, H = 1, scroll = 0, moving = true, high = PX, cx = 0;
  s.onResize((w, h) => { W = w; H = h; const phone = w <= 900; high = phone ? Math.max(17.2, (15.5 * h) / w) : Math.min(PX, (64 * h) / w); cx = phone ? 14 : 0; });
  const tgt = new Vector3();
  function place() {
    const phone = W <= 900, az = MathUtils.degToRad(ptr.sx * 5.5 + (st.x - 0) * 0.0), el = MathUtils.degToRad(st.el - ptr.sy * 1.6 + scroll * 9), dist = high / st.zoom / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
    // the pavement keeps its place near the bottom of the frame
    tgt.set(cx + st.x + pan.x, high * (phone ? 0.385 : 0.397) / st.zoom, 0);
    camera.position.set(tgt.x + dist * Math.sin(az) * Math.cos(el), tgt.y + dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el)); camera.lookAt(tgt); camera.near = Math.max(5, dist - 40); camera.far = dist + 90;
    const d = st.van; van.position.x = d; wheels.forEach((q) => { q.rotation.z = -d / 0.5; }); body.position.y = -0.17 + st.bob;
    post.position.y = -4 * (1 - st.sign); post.rotation.z = (1 - st.sign) * -0.12; post.visible = st.sign > 0.001; boxes.position.y = (1 - st.box) * 1.5; boxes.visible = st.box > 0.001;
  }
  s.onFrame((dt, t) => {
    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 4); ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 4);
    if (!pan.on) { pan.x += pan.v * dt; pan.v *= Math.exp(-dt * 4.5); }
    if (moving) renderer.shadowMap.needsUpdate = true;
    place(); camera.updateProjectionMatrix();
    return moving || Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > 0.002 || Math.abs(pan.v) > 0.02 || pan.on;
  });
  // drag along the street; vertical scrolling is left to the page
  let px = 0, pt = 0; const lim = () => Math.max(0, 33 - ((high * W) / H) / 2);
  canvas.addEventListener('pointerdown', (e) => { pan.on = true; pan.v = 0; px = e.clientX; pt = e.timeStamp; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!pan.on) return; const d = ((px - e.clientX) / H) * high; pan.x = MathUtils.clamp(pan.x + d, -lim() - cx, lim() - cx); pan.v = (d / Math.max(8, e.timeStamp - pt)) * 600; px = e.clientX; pt = e.timeStamp; s.invalidate(); });
  const up = () => { pan.on = false; if (reduced) pan.v = 0; s.invalidate(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const final = () => { Object.assign(st, { van: 0, sign: 1, box: 1, bob: 0, el: 8, x: 0, zoom: 1 }); u.lit.value = 1; u.paint.value = 1; halo.opacity = 1; };
  if (reduced) final(); else { st.van = -60; u.lit.value = 0; }
  await s.start(); if (!reduced) { st.sign = st.box = halo.opacity = 1; st.van = 0; place(); camera.updateProjectionMatrix(); await warm(s); st.sign = st.box = halo.opacity = 0; st.van = -60; }
  if (reduced) { moving = false; s.invalidate(); }
  return {
    ...s,
    pointer(x, y) { ptr.x = x; ptr.y = y; s.invalidate(); }, scroll(k) { scroll = k; s.invalidate(); },
    intro() {
      if (reduced) return;
      const phone = W <= 900, T = 2.5, tl = gsap.timeline({ onComplete() { moving = false; s.invalidate(); } });
      tl.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'none' }, 0)
        .fromTo(st, { zoom: 1.05, el: 5 }, { zoom: 1, el: 8, duration: T, ease: 'power2.out' }, 0)
        .fromTo(st, { van: -56 }, { van: 0, duration: T, ease: 'power2.out', onUpdate() { u.lit.value = Math.max(u.lit.value, Math.min(1, (st.van + VAN + 7 + 30) / 60)); } }, 0.1)
        .to(u.lit, { value: 1, duration: 0.5 }, T)
        .fromTo(st, { sign: 0 }, { sign: 1, duration: 0.6, ease: 'back.out(1.6)' }, 0.62)
        .to(halo, { opacity: 1, duration: 0.7 }, 1.0)
        .to(st, { bob: -0.05, duration: 0.12, ease: 'power1.out' }, T - 0.25).to(st, { bob: 0, duration: 0.45, ease: 'elastic.out(1,.4)' }, T - 0.1)
        .fromTo(st, { box: 0 }, { box: 1, duration: 0.5, ease: 'bounce.out' }, T - 0.1)
        .fromTo(u.paint, { value: 0 }, { value: 1, duration: 2.2, ease: 'power1.inOut' }, 0.9);
      if (phone) tl.fromTo(st, { x: -29 }, { x: 0, duration: T, ease: 'power2.inOut' }, 0);
    },
  };
}
