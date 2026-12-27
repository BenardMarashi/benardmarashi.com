// Adding machine (models-src/photo/accounting.py) with a real paper ribbon feeding out of it. The light on the machine, the keys, the
// stamp and the floor is computed by Cycles and baked, so it is exact from every side; only reflections, and the shadows of what moves, are live.
import * as THREE from 'three';
import { createStage, reduced, small } from '../stage3d.js';
import { layout, money, CLOSING } from './tape.js';
import { t as tt } from '../lang.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const TW = 3.1, U = TW / 330, SLOT = new THREE.Vector3(0, 3.36, -2.79);
const MONO = '"Martian Mono Variable"', SANS = '"Familjen Grotesk Variable"';
export const LEGEND = { pct: '%', div: '÷', taxp: 'TAX+', sign: '±', mul: '×', taxm: 'TAX−', sub: '◇', minus: '−', total: '∗', clear: 'C', dot: '.', plus: '+' };
const CELLS = 'pct 7 8 9 div taxp sign 4 5 6 mul taxm sub 1 2 3 minus total clear 0 00 dot plus'.split(' '); // in the 5 x 5 sheet of baked keys
const VER = '?v=2';

export async function machine(canvas) {
  const s = await createStage(canvas, { fov: 17, near: 8, far: 80, exposure: 1.0, environment: 0.55, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = s;
  const tl = new THREE.TextureLoader(), tex = (n) => tl.loadAsync(`/work/accounting-tex-${n}.webp${VER}`).then((t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [glb, caseT, keyT, stampT, shadeT, shadeS] = await Promise.all([s.load('/work/models/accounting.glb' + VER), tex('case'), tex('keys'), tex('stamp'), tex('shade'), tex('shade-stamp'),
    document.fonts.load(`600 20px ${MONO}`), document.fonts.load(`700 60px ${SANS}`)]);
  const model = glb.scene, rig = new THREE.Group(); rig.add(model); scene.add(rig);
  const node = (n) => model.getObjectByName(n);
  /** Baked light as the surface, live reflections on top (held back in the corners), and the live shadow of the paper and the stamp. */
  function baked(map, { rough = .4, metal = 0, tint = '#000', keep = 1, occ = false, spec = 1 } = {}) {
    const m = new THREE.MeshPhysicalMaterial({ color: tint, emissive: '#fff', emissiveMap: map, roughness: rough, metalness: metal, specularIntensity: spec });
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <emissivemap_fragment>', `vec4 bk=texture2D(emissiveMap,vEmissiveMapUv); totalEmissiveRadiance=bk.rgb*mix(vec3(.56,.5,.58),vec3(1.),getShadowMask())*${keep.toFixed(2)};`)
      .replace('#include <aomap_fragment>', occ ? 'float oc=smoothstep(.1,.85,bk.a); reflectedLight.indirectSpecular*=oc; reflectedLight.directSpecular*=oc;' : ''); };
    m.customProgramCacheKey = () => `baked${keep}${occ}`; // same source, other numbers: must not share a program
    return m;
  }
  const SURF = { shell: { rough: .34 }, deck: { rough: .5, spec: .6 }, base: { rough: .6, spec: .5 }, dark: { rough: .5, spec: .6 }, glass: { rough: .1 }, keywine: { rough: .34 }, steel: { rough: .3, metal: 1, tint: '#a4a8b0', keep: .16 }, rubber: { rough: .75, spec: .4 }, paper: { rough: .95, spec: .2 }, core: { rough: .85, spec: .3 }, wood: { rough: .22 } };
  for (const [n, map, occ] of [['case', caseT, true], ['stamp', stampT, false]]) node(n).traverse((o) => { if (o.isMesh) { o.material = baked(map, { ...SURF[o.material.name], occ }); o.receiveShadow = n === 'case'; o.castShadow = false; } });

  /* ---- keys: each has its own cell of the baked sheet, legend included ---- */
  const keys = []; model.traverse((o) => { if (o.name.startsWith('key_')) keys.push(o); });
  { const m = baked(keyT, { rough: .3 }), n = 5;
    keys.forEach((k) => { const id = k.name.slice(4), c = CELLS.indexOf(id); k.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(), a = g.attributes.uv, uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { uv[i * 2] = (a.getX(i) + c % n) / n; uv[i * 2 + 1] = (a.getY(i) + (c / n | 0)) / n; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.geometry = g; o.material = m; o.receiveShadow = true; o.castShadow = false; }); k.userData = { id, y: k.position.y, d: 0 }; }); }

  /* ---- display ---- */
  const dc = document.createElement('canvas'); dc.width = 1280; dc.height = 176; const dg = dc.getContext('2d'), dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8; let shown = '';
  s.display = (txt) => { if (txt === shown) return; shown = txt; dg.fillStyle = '#12060d'; dg.fillRect(0, 0, 1280, 176); dg.font = `600 122px ${MONO}`; dg.textAlign = 'right'; dg.textBaseline = 'middle'; dg.fillStyle = '#ffdf5a'; dg.fillText(txt, 1236, 94); dt.needsUpdate = true; s.invalidate(); };
  { const a = .863, m = new THREE.Mesh(new THREE.PlaneGeometry(6.47, .9), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: dt, emissiveIntensity: 1, roughness: .15 })); m.position.set(0, 2.663 + .045 * Math.cos(a), -1.704 + .045 * Math.sin(a)); m.rotation.x = a - Math.PI / 2; m.receiveShadow = true; model.add(m); }

  { const c = document.createElement('canvas'); c.width = 900; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = `700 118px ${SANS}`; g.letterSpacing = '-5px'; g.textBaseline = 'middle'; g.fillText('Tuppenworth', 150, 80); g.beginPath(); g.arc(46, 76, 42, 0, 7); g.fill(); g.lineWidth = 11; g.beginPath(); g.arc(88, 76, 37, 0, 7); g.fillStyle = '#3346cf'; g.fill(); g.strokeStyle = '#fff'; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .35), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: '#f3e6ea' })); m.position.set(-2.5, .66, 4.957); model.add(m); }

  /* ---- what is printed ---- */
  const { lines, length } = layout(), LEN = length * U, K = small ? 2.2 : 3.1, pc = document.createElement('canvas'); pc.width = Math.round(330 * K); pc.height = Math.round(length * K);
  { const g = pc.getContext('2d'); g.scale(K, K); g.fillStyle = '#fffdfa'; g.fillRect(0, 0, 330, length);
    let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { g.strokeStyle = rnd() > .5 ? 'rgba(150,96,110,.055)' : 'rgba(255,255,255,.5)'; g.lineWidth = .3 + rnd() * .35; const x = rnd() * 330, y = rnd() * length, a = rnd() * 6.3, l = 3 + rnd() * 9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + rnd() * 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } // fibre
    g.fontStretch = 'semi-condensed'; for (const l of lines) { const sz = l.bold ? 19 : 16, f = `${l.bold ? 700 : 560} ${sz}px ${MONO}`; g.font = f; g.fillStyle = l.red ? '#cf1f52' : '#430b20'; g.textAlign = 'left'; g.fillText(l.a, 20, l.y); g.textAlign = 'right'; g.fillText(l.b, 311, l.y); if (l.rule) { g.fillRect(20, l.y - 26, 291, 1.4); g.fillRect(20, l.y + 9, 291, 1.4); } }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 47; i++) g.lineTo(i * 330 / 47, i % 2 ? 5.5 : .5); g.lineTo(330, 0); g.fill(); g.globalCompositeOperation = 'source-over'; }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // the stamp's ink, laid over the paper in the shader
  const ink = document.createElement('canvas'); ink.width = 768; ink.height = 384; { const g = ink.getContext('2d'); g.translate(384, 192); g.rotate(-.12); g.strokeStyle = g.fillStyle = '#2f3fc4'; g.lineWidth = 17; g.beginPath(); g.roundRect(-335, -124, 670, 248, 20); g.stroke(); g.font = `700 176px ${SANS}`; g.textAlign = 'center'; g.fillText(tt('CLOSED', 'MBYLLUR'), 0, 60, 600); g.globalCompositeOperation = 'destination-out'; let q = 9; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.globalAlpha = .25 + rnd() * .6; g.beginPath(); g.arc((rnd() - .5) * 760, (rnd() - .5) * 340, .6 + rnd() * 2.1, 0, 7); g.fill(); } }
  const it = new THREE.CanvasTexture(ink); it.colorSpace = THREE.SRGBColorSpace; it.anisotropy = 8;

  /* ---- ribbon: front, back and both cut edges ---- */
  const N = small ? 150 : 240, C = 7, TH = .02, V = (N + 1) * C * 2, pos = new Float32Array((V + (N + 1) * 4) * 3), nor = new Float32Array(pos.length), uv = new Float32Array(pos.length / 3 * 2), ix = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; ix.push(a, a + 1, b, b, a + 1, b + 1); const o = (N + 1) * C; ix.push(o + a, o + b, o + a + 1, o + b, o + b + 1, o + a + 1); }
  for (let i = 0; i < N; i++) for (let e = 0; e < 2; e++) { const a = V + i * 4 + e * 2, b = a + 4; e ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); rg.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); rg.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage)); rg.setIndex(ix); rg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, -3), 14);
  const sunDir = new THREE.Vector3(-5, 8.5, 7.5).normalize(), UN = { tInk: { value: it }, uInk: { value: reduced ? 1 : 0 }, uAt: { value: new THREE.Vector4(.5, (length - 98) / length, 2.5 / TW, 1.25 / LEN) }, uSun: { value: sunDir } };
  const paper = new THREE.MeshStandardMaterial({ map: pt, roughness: .93, alphaTest: .5, side: THREE.DoubleSide, envMapIntensity: 1.15 });
  paper.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, UN);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBack; varying float vBack; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBack=aBack; vUp=position.y-3.36;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBack; varying float vUp; uniform sampler2D tInk; uniform float uInk; uniform vec4 uAt; uniform vec3 uSun;')
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); vec2 k=(vec2(vMapUv.x,1.-vMapUv.y)-uAt.xy)/uAt.zw+.5; vec4 nk=(k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.)?texture2D(tInk,vec2(k.x,1.-k.y)):vec4(0.);
        vec3 fr=mix(tx.rgb,tx.rgb*mix(vec3(1.),nk.rgb,.96),nk.a*uInk); vec3 bk=vec3(.985,.955,.95)*mix(vec3(1.),tx.rgb,.09); // print ghosts through to the back
        diffuseColor=vec4(vBack>1.5?vec3(.97,.93,.92):mix(fr,bk,step(.5,vBack)),tx.a>.001?tx.a:0.); diffuseColor.rgb*=mix(vec3(.5,.36,.42),vec3(1.),smoothstep(-.05,.75,vUp));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.84)*max(0.,dot(-normal,L))*.17; }`); }; // light coming through the sheet
  const aB = new Float32Array(pos.length / 3); aB.fill(1, (N + 1) * C, V); aB.fill(2, V); rg.setAttribute('aBack', new THREE.BufferAttribute(aB, 1));
  const ribbon = new THREE.Mesh(rg, paper); ribbon.castShadow = ribbon.receiveShadow = true; ribbon.frustumCulled = false; rig.add(ribbon);
  const P = new Float32Array((N + 1) * 3); // y, z, angle along the paper, from the slot
  const view = { dist: 37, x: .69, y: .5, yaw: -.42, pitch: .235, low: 0 }; // low: how much sooner the tape curls over, so it stays inside a stacked frame
  function shape(L, sway = 0) {
    const st = L / N; let y = SLOT.y, z = SLOT.z, th = .13; const amp = ss(1.5, 8, L);
    for (let i = 0; i <= N; i++) { const u = L - i * st; P[i * 3] = y; P[i * 3 + 1] = z; P[i * 3 + 2] = th;
      const curl = mix(.8, 1.75, clamp(1 - u / (6.2 + view.low)) ** 1.3), k = mix(.018 + sway * .02 * (i / N), curl + sway * .05, ss(6.7 + view.low, 5.2 + view.low, u) * amp); th += k * st; y += Math.cos(th) * st; z -= Math.sin(th) * st; }
    for (let i = 0; i <= N; i++) { const a = P[i * 3 + 2], ny = Math.sin(a), nz = Math.cos(a), v = 1 - (L - i * st) / LEN, bow = .035 * Math.min(1, i / 20) * (1 - amp * ss(5, 3, L - i * st));
      for (let j = 0; j < C; j++) { const t = j / (C - 1), x = (t - .5) * TW, b = bow * (1 - (2 * t - 1) ** 2), sl = -bow * -4 * (2 * t - 1) / TW * -1; for (let f = 0; f < 2; f++) { const k = (f * (N + 1) * C + i * C + j), q = f ? -1 : 1, h = b + q * TH / 2; pos[k * 3] = x; pos[k * 3 + 1] = P[i * 3] + ny * h; pos[k * 3 + 2] = P[i * 3 + 1] + nz * h; const m = Math.hypot(1, sl); nor[k * 3] = q * -sl / m; nor[k * 3 + 1] = q * ny / m; nor[k * 3 + 2] = q * nz / m; uv[k * 2] = t; uv[k * 2 + 1] = 1 - v0(L, i, st); } }
      for (let e = 0; e < 2; e++) for (let f = 0; f < 2; f++) { const k = V + i * 4 + e * 2 + f, h = (f ? -1 : 1) * TH / 2; pos[k * 3] = (e ? .5 : -.5) * TW; pos[k * 3 + 1] = P[i * 3] + ny * h; pos[k * 3 + 2] = P[i * 3 + 1] + nz * h; nor[k * 3] = e ? 1 : -1; nor[k * 3 + 1] = nor[k * 3 + 2] = 0; uv[k * 2] = .5; uv[k * 2 + 1] = 1 - v0(L, i, st); } }
    for (const a of ['position', 'normal', 'uv']) rg.attributes[a].needsUpdate = true;
  }
  const v0 = (L, i, st) => clamp((L - i * st) / LEN, .0002, 1); // free end is always the first line printed

  /* ---- light, floor ---- */
  const sun = new THREE.DirectionalLight('#fff4ea', 2.7); sun.position.copy(sunDir).multiplyScalar(20).add(new THREE.Vector3(0, 3, 0)); sun.target.position.set(0, 3.5, 0); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8.5, bottom: -8.5, near: 4, far: 40 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; sun.shadow.radius = 5; scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#ffc2d4', 1.1); rim.position.set(8, 5, -7); scene.add(rim, new THREE.HemisphereLight('#fff', '#f49ab4', .55));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#7c1238', opacity: .13 })); floor.receiveShadow = true; rig.add(floor);
  // the soft shadow round the feet, from the same bake; the stamp's part leaves with the stamp
  const shade = (map, y) => { map.flipY = false; const g = new THREE.PlaneGeometry(28, 24).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(0, y, -1); rig.add(o); return o; };
  shade(shadeT, .004); const under = shade(shadeS, .008);

  /* ---- stamp ---- */
  const stamp = new THREE.Group(); model.add(stamp); stamp.add(node('stamp')); const REST = { p: new THREE.Vector3(-6.05, 0, 2.7), r: new THREE.Euler(0, .5, 0) }, sq = [new THREE.Quaternion().setFromEuler(REST.r), new THREE.Quaternion()], hitP = new THREE.Vector3(), tmp = new THREE.Vector3(), tq = new THREE.Quaternion();
  const S = { feed: reduced ? LEN : .5, stamp: reduced ? 2 : 0, ink: reduced ? 1 : 0, kick: 0, yaw: 0, tilt: 0, sway: 0 };
  function placeStamp() { // 0 resting, 1 on the paper, 2 resting again
    const t = S.stamp <= 1 ? S.stamp : 2 - S.stamp, at = 98 * U / (LEN / N) | 0, a = P[at * 3 + 2]; hitP.set(0, P[at * 3] + Math.sin(a) * .06, P[at * 3 + 1] + Math.cos(a) * .06); tq.setFromEuler(new THREE.Euler(Math.PI / 2 - a, 0, 0)); sq[1].setFromAxisAngle(tmp.set(0, 0, 1), .12).multiply(tq);
    const e = ss(0, .82, t); stamp.quaternion.slerpQuaternions(sq[0], sq[1], e); const back = (1 - ss(.72, 1, t)) * 2.6 * e; tmp.set(0, 1, 0).applyQuaternion(stamp.quaternion); stamp.position.lerpVectors(REST.p, hitP, e).addScaledVector(tmp, back); stamp.position.y += Math.sin(e * Math.PI) * 1.1; under.material.opacity = 1 - ss(0, .2, t); stamp.traverse((o) => { o.castShadow = t > .1; }); }
  let press = 0; s.press = (id) => { const k = keys.find((q) => q.userData.id === id); if (k) k.userData.d = 1; };

  const T = new THREE.Vector3(0, 3.85, -.6); let cw = 1, ch = 1;
  s.onResize((w, h) => { cw = w; ch = h; const a = w / h; if (w < 900) Object.assign(view, { dist: Math.max(36.5, 36.5 * .72 / a), x: .54, y: .49, yaw: -.3, low: 2.3 }); else Object.assign(view, { dist: 38.5 * Math.max(1, 1.5 / a), x: .715, y: .5, yaw: -.36, low: 0 }); s.invalidate(); });
  s.onFrame((dt, t) => {
    UN.uInk.value = S.ink; const L = clamp(S.feed, .3, LEN), sway = reduced ? 0 : (Math.sin(t * .9) * .25 + S.sway); shape(L, sway); placeStamp();
    for (const k of keys) { const u = k.userData; u.d *= Math.exp(-dt * 13); k.position.y = u.y - u.d * .15; }
    rig.position.y = -S.kick * .05; const yaw = view.yaw + S.yaw, p = clamp(view.pitch + S.tilt, .06, .9), d = view.dist;
    camera.position.set(T.x + Math.sin(yaw) * Math.cos(p) * d, T.y + Math.sin(p) * d, T.z + Math.cos(yaw) * Math.cos(p) * d); camera.lookAt(T); camera.setViewOffset(cw, ch, -(view.x - .5) * cw, -(view.y - .5) * ch, cw, ch);
    return !reduced; });

  const ray = new THREE.Raycaster(), m2 = new THREE.Vector2();
  s.keyAt = (x, y) => { m2.set(x / cw * 2 - 1, 1 - y / ch * 2); ray.setFromCamera(m2, camera); const h = ray.intersectObjects(keys, true)[0]; let o = h?.object; while (o && !o.name.startsWith('key_')) o = o.parent; return o?.userData.id; };
  s.display(reduced ? money(CLOSING) : '0.00'); shape(clamp(S.feed, .3, LEN)); placeStamp();
  // after how much paper each line has come out of the slot
  return Object.assign(s, { S, LEN, lines: lines.map((l) => ({ ...l, at: (l.y + 20) * U })) });
}
