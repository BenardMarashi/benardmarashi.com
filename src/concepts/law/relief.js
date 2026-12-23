// The survey model: eroded relief baked by models-src/concepts/law-terrain.mjs, everything standing on it built here.
// Units: 1 = 100 map px (400 ft). Map x -> X, map y -> Z, height -> Y.
import * as THREE from 'three';
import { createStage, reduced, small } from '../stage3d.js';

const X0 = 560, Y0 = -180, W = 1200, H = 1040, CX = 1115, CY = 420, FRONT = (Y0 + H - CY) / 100;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const TILT = -7 * Math.PI / 180, ct = Math.cos(TILT), st = Math.sin(TILT);
const lot = (x, y) => { const a = x - 1115, b = y - 420; return [1115 + a * ct - b * st, 420 + a * st + b * ct]; }; // lot frame -> map

export async function relief(canvas) {
  const s = await createStage(canvas, { fov: 26, near: 1, far: 80, exposure: 1.02, environment: 0.42, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = s;
  const [buf, reliefTex] = await Promise.all([
    fetch('/work/law-tex-height.bin').then((r) => r.arrayBuffer()),
    new THREE.TextureLoader().loadAsync('/work/law-tex-relief.webp'),
    document.fonts.load('700 40px "Besley Variable"'), document.fonts.load('600 20px "Hanken Grotesk Variable"'),
  ]);
  const gw = 321, gh = 279, raw = new Uint16Array(buf), Z = Float32Array.from(raw, (v) => v / 65535 * 300 - 60);
  const hAt = (x, y) => { const u = clamp((x - X0) / W) * (gw - 1.001), v = clamp((y - Y0) / H) * (gh - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * gw + i; return mix(mix(Z[k], Z[k + 1], a), mix(Z[k + gw], Z[k + gw + 1], a), b); };
  const pos = (x, y, up = 0) => new THREE.Vector3((x - CX) / 100, (Math.max(hAt(x, y), 0) + up) / 100, (y - CY) / 100);

  reliefTex.colorSpace = THREE.NoColorSpace; reliefTex.flipY = false; reliefTex.anisotropy = 8;
  const hTex = new THREE.DataTexture(Uint16Array.from(Z, (v) => THREE.DataUtils.toHalfFloat(v)), gw, gh, THREE.RedFormat, THREE.HalfFloatType);
  hTex.minFilter = hTex.magFilter = THREE.LinearFilter; hTex.needsUpdate = true;

  /* what is printed on the ground: lot lines, names, bearings */
  const PX = 730, PY = 190, PW = 800, PH = 450, print = document.createElement('canvas'), K = small ? 1.8 : 2.56;
  print.width = PW * K; print.height = PH * K;
  { const c = print.getContext('2d'); c.scale(K, K); c.translate(-PX, -PY); c.strokeStyle = c.fillStyle = '#10292e'; c.lineJoin = 'round';
    c.lineWidth = 2.6; c.setLineDash([26, 6, 5, 6]); c.beginPath(); c.moveTo(1530, 256); c.lineTo(786, 256); c.lineTo(786, 586); c.lineTo(1530, 586); c.stroke();
    c.lineWidth = 1.7; c.setLineDash([6, 5]); for (const p of ['M905 586C905 545 925 520 945 507', 'M1300 586C1300 566 1290 552 1262 542']) c.stroke(new Path2D(p)); c.setLineDash([]);
    const t = (s2, x, y, f, a = 'left') => { c.font = f; c.textAlign = a; c.lineWidth = 5; c.strokeStyle = 'rgba(226,235,215,.85)'; c.strokeText(s2, x, y); c.fillText(s2, x, y); };
    const b = '"Besley Variable"', g = '600 15px "Hanken Grotesk Variable"';
    t('Lot 3', 812, 308, `700 34px ${b}`); t('40 acres', 813, 332, `500 18px ${b}`); t('Lot 4', 1250, 308, `700 34px ${b}`); t('Grazing lease', 1251, 332, `500 18px ${b}`);
    t('N 89°14′ E, 1,320 ft', 951, 246, g, 'center'); t('N 89°14′ E', 1390, 246, g, 'center'); c.save(); c.translate(774, 372); c.rotate(-Math.PI / 2); t('N 0°46′ W, 1,320 ft', 0, 0, g, 'center'); c.restore(); }
  const pTex = new THREE.CanvasTexture(print); pTex.colorSpace = THREE.SRGBColorSpace; pTex.flipY = false; pTex.anisotropy = 8; pTex.wrapS = pTex.wrapT = THREE.ClampToEdgeWrapping;

  const U = { tH: { value: hTex }, tR: { value: reliefTex }, tP: { value: pTex }, uStrip: { value: 0 }, uTime: { value: 0 }, uNM: { value: 1 } };
  const col = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const COMMON = `
    uniform sampler2D tH; uniform float uTime;
    float hgt(vec2 uv){ vec2 sz=vec2(${gw}.,${gh}.); vec2 p=uv*(sz-1.)+.5; vec2 f=fract(p-.5), i=floor(p-.5)+.5; // cubic B-spline in four taps
      vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w3=f*f*f/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3; vec2 a=(i-1.+w1/g0)/sz, b=(i+1.+w3/g1)/sz;
      return mix(mix(texture2D(tH,b).r,texture2D(tH,vec2(a.x,b.y)).r,g0.x),mix(texture2D(tH,vec2(b.x,a.y)).r,texture2D(tH,a).r,g0.x),g0.y); }
    float line(float h,float step,float w){ float q=h/step, d=abs(fract(q-.5)-.5), f=max(fwidth(q),1e-5); return (1.-smoothstep(w-.6,w+.6,d/f))*(1.-smoothstep(.25,.6,f)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }`;
  const patch = (m, head, colour, normal = '', after = '') => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec3 vO; attribute float aBed; varying float vBed;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vBed=aBed; vM=position.xz*100.+vec2(${CX}.,${CY}.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; varying vec3 vO; varying float vBed; float gAO=1.;${COMMON}\n${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`).replace('#include <normal_fragment_maps>', normal).replace('#include <aomap_fragment>', after); };
    m.customProgramCacheKey = () => head + colour + normal; return m; };

  /* ground */
  const land = new THREE.Group(); scene.add(land);
  const bed = (g) => { g.setAttribute('aBed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
  const tg = new THREE.BufferGeometry();
  { const sk = small ? 2 : 1, nx = Math.floor((gw - 1) / sk) + 1, ny = Math.floor((gh - 1) / sk) + 1, p = new Float32Array(nx * ny * 3), nn = new Float32Array(nx * ny * 3), ix = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = i * sk / (gw - 1) * W + X0, y = j * sk / (gh - 1) * H + Y0; p[k * 3] = (x - CX) / 100; p[k * 3 + 1] = Z[j * sk * gw + i * sk] / 100; p[k * 3 + 2] = (y - CY) / 100; nn[k * 3 + 1] = 1;
      if (i && j) { const a = k - nx - 1, b = k - nx, c = k - 1; if (Math.max(p[a * 3 + 1], p[b * 3 + 1], p[c * 3 + 1], p[k * 3 + 1]) > -.02) ix.push(a, c, b, b, c, k); } }
    tg.setAttribute('position', new THREE.BufferAttribute(p, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); tg.setIndex(ix); bed(tg); }
  const ground = new THREE.Mesh(tg, patch(new THREE.MeshStandardMaterial({ roughness: .86 }), `
    uniform sampler2D tR,tP; uniform float uStrip; uniform mat3 normalMatrix;
    vec2 toLot(vec2 m){ vec2 d=m-vec2(1115.,420.); return vec2(1115.,420.)+vec2(d.x*${ct.toFixed(6)}+d.y*${st.toFixed(6)},-d.x*${st.toFixed(6)}+d.y*${ct.toFixed(6)}); }`, `
    vec2 uvm=(vM-vec2(${X0}.,${Y0}.))/vec2(${W}.,${H}.); float h=hgt(uvm); vec3 rl=texture2D(tR,uvm).rgb; gAO=rl.b; vec2 sl=(rl.rg-.5)*2.; float steep=length(sl);
    vec3 c=mix(${col('#9ab595')},${col('#b9cbb0')},smoothstep(2.,26.,h)); c=mix(c,${col('#d3d8c0')},smoothstep(26.,80.,h)); c=mix(c,${col('#f3f2ea')},smoothstep(80.,150.,h));
    c=mix(c,${col('#8f9a8a')},smoothstep(.5,.85,steep)*.55); c*=.93+.14*vn(vM*.09)*.6+.08*vn(vM*.7);
    c=mix(${col('#6d8d7c')},c,smoothstep(.2,2.6,h));
    vec2 L=toLot(vM); float inA=step(786.,L.x)*step(L.x,1116.)*step(256.,L.y)*step(L.y,586.); c=mix(c,vec3(.86,.9,.8),inA*.16);
    c=mix(c,${col('#2b5c52')},line(h,5.,.55)*.42*smoothstep(1.,3.,h)); c=mix(c,${col('#1c463f')},line(h,25.,1.)*.62*smoothstep(3.,6.,h));
    float sx=smoothstep(1115.5,1116.5,L.x)*(1.-smoothstep(1151.,1152.,L.x)), sy=smoothstep(255.5,256.5,L.y)*(1.-smoothstep(585.5,586.5,L.y))*(1.-smoothstep(uStrip-3.,uStrip,(L.y-256.)/330.*340.));
    float e=(L.x+L.y)/10.5, ew=fwidth(e), hz=smoothstep(.25-ew,.25+ew,abs(fract(e)-.5)); c=mix(c,mix(${col('#f0b08f')},${col('#ec4312')},hz),sx*sy*.94);
    vec2 q=(L-vec2(${PX}.,${PY}.))/vec2(${PW}.,${PH}.); if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ vec4 k=texture2D(tP,q); c=mix(c,k.rgb,k.a*.94); }
    diffuseColor.rgb=c*mix(.62,1.,gAO);`, `
    { vec2 r=(texture2D(tR,(vM-vec2(${X0}.,${Y0}.))/vec2(${W}.,${H}.)).rg-.5)*2.3; normal=normalize(normalMatrix*vec3(r.x,sqrt(max(.02,1.-dot(r,r))),r.y)); }`, `
    reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*gAO;`));
  ground.receiveShadow = ground.castShadow = true; land.add(ground);

  /* cut face of the block: rock above the lake, lake bed and resin below */
  const wall = (x0, x1, n, top, bot, bedf) => { const p = [], nn = [], b = [], ix = []; for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), t = top(x); p.push((x - CX) / 100, t / 100, FRONT, (x - CX) / 100, bot / 100, FRONT); nn.push(0, 0, 1, 0, 0, 1); b.push(bedf(x), bedf(x)); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('aBed', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(ix); return g; };
  const yF = Y0 + H - .01, bedAt = (x) => x < X0 ? Math.max(hAt(X0, yF) - (X0 - x) * .06, -58) : hAt(x, yF);
  const face = patch(new THREE.MeshStandardMaterial({ roughness: .7 }), '', `
    float y=vO.y*100., w=6.*sin(vM.x*.008)+9.*vn(vec2(vM.x*.012,3.))+3.*vn(vec2(vM.x*.05,y*.05)), t=y+w; vec3 c=${col('#c9d6b8')};
    c=mix(c,${col('#a9bf9f')},1.-smoothstep(9.,9.6,t)); c=mix(c,${col('#7c9f8d')},1.-smoothstep(-8.,-7.4,t)); c=mix(c,${col('#4d7f79')},1.-smoothstep(-24.,-23.4,t)); c=mix(c,${col('#2d5f63')},1.-smoothstep(-44.,-43.4,t)); c*=.94+.12*vn(vec2(vM.x*.3,y*1.4));
    if(y<0.&&y>vBed){ c=mix(${col('#3f8f93')},${col('#0c333b')},smoothstep(0.,-26.,y)); roughnessFactor0=.25; }
    c=mix(c,vec3(.95,.97,.9),(1.-smoothstep(.3,1.3,abs(y-max(vBed,0.))))*.75); diffuseColor.rgb=c;`.replace('roughnessFactor0=.25;', ''));
  const upper = new THREE.Mesh(wall(700, X0 + W, 300, (x) => Math.max(hAt(x, yF), 0), 0, (x) => hAt(x, yF)), face); land.add(upper);
  scene.add(new THREE.Mesh(wall(-1400, X0 + W, 500, () => 0, -95, bedAt), face));

  /* lake */
  const wg = new THREE.PlaneGeometry(32, 26).rotateX(-Math.PI / 2).translate(-3, 0, FRONT - 13); bed(wg);
  const water = new THREE.Mesh(wg, patch(new THREE.MeshPhysicalMaterial({ roughness: .42, envMapIntensity: .3, specularIntensity: .2 }), `
    vec2 rip(vec2 p,float t){ vec2 g=vec2(0.); float a=1.; for(int i=0;i<4;i++){ float e=.12; vec2 q=p+vec2(t*.35,t*.21)*(i%2==0?1.:-1.); float n=vn(q); g+=a*vec2(vn(q+vec2(e,0.))-n,vn(q+vec2(0.,e))-n)/e; p=p*mat2(1.5,1.1,-1.1,1.5)+3.7; a*=.55; } return g; }`, `
    vec2 uvm=(vM-vec2(${X0}.,${Y0}.))/vec2(${W}.,${H}.); float far=max(0.,-uvm.x)*${W}., h=hgt(clamp(uvm,0.,1.))-far*.06-4.*(vn(vM*.012)-.5)*min(1.,far*.02);
    float dp=clamp(-h,0.,90.); vec3 c=mix(${col('#5fa9a4')},${col('#1b626a')},smoothstep(0.,7.,dp)); c=mix(c,${col('#0f434c')},smoothstep(5.,26.,dp)); c=mix(c,${col('#0a2a32')},smoothstep(22.,62.,dp));
    c=mix(c,${col('#3c7f84')},line(h,7.,.5)*.34*smoothstep(3.,9.,dp));
    float sh=dp+1.1*sin(uTime*.7+vM.y*.02+vM.x*.013); c+=vec3(.55,.68,.62)*(1.-smoothstep(.0,.9,abs(sh-1.6)))*.35*step(.05,dp);
    c=mix(c,${col('#0a2a32')},smoothstep(120.,-420.,vM.y)); diffuseColor.rgb=c;`, `
    { vec2 r=rip(vM*.045,uTime)*.03+rip(vM*.13+9.,uTime*1.2)*.012; normal=normalize((viewMatrix*vec4(normalize(vec3(-r.x,1.,-r.y)),0.)).xyz); }`));
  water.receiveShadow = true; scene.add(water);

  /* creek */
  const creek = []; for (let i = 0; i <= 300; i++) { const t = i / 300; creek.push([1660 - t * 985, 150 - t * 30 + t * t * 470 + Math.sin(t * 15) * 26 * (1 - .3 * t) + Math.sin(t * 34) * 7, t]); }
  { const p = [], nn = [], uv = [], ix = []; let n = 0; for (let i = 0; i < creek.length; i++) { const [x, y, t] = creek[i], a = creek[Math.max(i - 1, 0)], b = creek[Math.min(i + 1, 300)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy); dx /= l; dy /= l; const w = 4 + 2.6 * t + Math.sin(i * .31) * .9 + Math.sin(i * .13) * .6, z = Math.max(62 * Math.pow(1 - t, 1.35) + .35, .3);
      if (hAt(x, y) < -4) break; for (const q of [-w, w]) { p.push((x - dy * q - CX) / 100, z / 100, (y + dx * q - CY) / 100); nn.push(0, 1, 0); uv.push(q / w, i * 3.6); } if (n) { const k = n * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); bed(g);
    const m = new THREE.MeshStandardMaterial({ roughness: .45, envMapIntensity: .25, side: THREE.DoubleSide }); m.defines.USE_UV = '';
    const mesh = new THREE.Mesh(g, patch(m, '', `float f=vn(vec2(vUv.x*2.2,vUv.y*.16-uTime*1.5))*.6+vn(vec2(vUv.x*4.,vUv.y*.35-uTime*2.4))*.4; vec3 c=mix(${col('#1d6f80')},${col('#5fb0b4')},smoothstep(.45,.85,f)); c=mix(c,${col('#cfe6da')},smoothstep(.8,1.,abs(vUv.x))*.5); diffuseColor.rgb=c;`)); mesh.receiveShadow = true; land.add(mesh); }

  /* things standing on the ground */
  const std = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const box = (w, h, d, b = .18) => { const q = new THREE.Shape(), x = w / 2 - b, y = d / 2 - b; q.moveTo(-x, -y); q.lineTo(x, -y); q.lineTo(x, y); q.lineTo(-x, y); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }).translate(0, 0, b).rotateX(-Math.PI / 2).scale(.01, .01, .01); };
  const inst = (g, m, list, parent = land) => { const o = new THREE.InstancedMesh(g, m, list.length), d = new THREE.Object3D(); list.forEach((l, i) => { d.position.copy(l.p); d.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0, 'YXZ'); d.scale.setScalar(l.s ?? 1); if (l.sy) d.scale.y = l.sy; d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = o.receiveShadow = true; o.userData = { list, d }; parent.add(o); return o; };
  const grow = (o, f) => { const { list, d } = o.userData; list.forEach((l, i) => { const v = f(l, i); d.position.copy(l.p); d.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0, 'YXZ'); d.scale.setScalar((l.s ?? 1) * Math.max(v, .0001)); if (l.sy) d.scale.y = l.sy * Math.max(v, .0001); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; };

  // fence: timber posts and three strands
  const FX = 1151.5, posts = [], wood = std('#c8a171', .8), wire = std('#33474a', .35, .8);
  for (let y = 226, i = 0; y <= 618; y += 16, i++) { const [mx, my] = lot(FX, y); const brace = i % 6 === 0; posts.push({ p: pos(mx, my, -1.5), ry: TILT * -1 + (Math.sin(i * 7.1) * .06), rz: Math.sin(i * 3.3) * .04, t: (y - 226) / 392, sy: (brace ? 1.22 : 1) * (1 + Math.sin(i * 5.7) * .04), s: brace ? 1.35 : 1 }); }
  const fence = inst(box(3.1, 17, 3.1, .45), wood, posts);
  const run = (x, up, rad, mat, y0 = 226, y1 = 618, seg = 180) => { const pts = []; for (let y = y0; y <= y1; y += 7) { const [a, b] = lot(x, y); pts.push(pos(a, b, up)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, rad / 100, 5), mat); m.castShadow = true; land.add(m); return m; };
  const wires = [5, 9, 13].map((u) => run(FX + 1.7, u, .42, wire));

  // deed line: a steel straightedge set in the ground on iron pins
  const steel = std('#16343a', .32, .55), DX = 1116, blade = new THREE.BufferGeometry();
  { const p = [], ix = [], prof = [[-1.7, -2], [-1.7, 6.2], [-1.1, 7], [1.1, 7], [1.7, 6.2], [1.7, -2]]; let n = 0; for (let y = 226; y <= 618; y += 4, n++) for (const [a, u] of prof) { const [mx, my] = lot(DX + a, y), [cx, cy] = lot(DX, y), v = pos(cx, cy, u); p.push((mx - CX) / 100, v.y, (my - CY) / 100); }
    for (let i = 1; i < n; i++) for (let k = 0; k < 5; k++) { const a = (i - 1) * 6 + k, b = i * 6 + k; ix.push(a, a + 1, b, b, a + 1, b + 1); } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setIndex(ix); const g = blade.toNonIndexed(); g.computeVertexNormals(); blade.copy(g); }
  steel.side = THREE.DoubleSide; const deed = new THREE.Mesh(blade, steel); deed.castShadow = deed.receiveShadow = true; land.add(deed);
  const pins = []; for (let i = 0; i <= 7; i++) { const y = 226 + i * 56, [a, b] = lot(DX, y); pins.push({ p: pos(a, b, -1), t: i / 7 }); }
  const pinG = new THREE.LatheGeometry([[0, 0], [1.1, 0], [1.1, 12], [1.35, 12.3], [2.5, 12.6], [2.9, 13.3], [2.9, 14.4], [2.4, 15.1], [0, 15.4]].map(([x, y]) => new THREE.Vector2(x / 85, y / 85)), 18);
  const pin = inst(pinG, steel, pins);

  // stone corner monuments with brass caps, and the surveyor's flags
  const corners = [[786, 256], [1116, 256], [1116, 586], [786, 586]].map(([x, y]) => { const [a, b] = lot(x, y); return { p: pos(a, b, -2), ry: -TILT }; });
  const stoneG = new THREE.CylinderGeometry(5.6, 8, 12, 4, 1).rotateY(Math.PI / 4); // tapered block, chamfered below
  { const sh = new THREE.Shape(); const b = 5.4; sh.moveTo(-b, -b); sh.lineTo(b, -b); sh.lineTo(b, b); sh.lineTo(-b, b); sh.closePath(); }
  stoneG.dispose(); const stones = inst(box(11, 13, 11, 1.8), std('#eceee2', .85), corners);
  const caps = inst(new THREE.LatheGeometry([[0, 13], [2.5, 13], [2.7, 13.2], [2.7, 13.6], [2.4, 13.9], [.6, 14], [0, 14.1]].map(([x, y]) => new THREE.Vector2(x / 100, y / 100)), 24), std('#b98a3e', .3, .9), corners);
  const pennant = () => { const g = new THREE.PlaneGeometry(.19, .12, 12, 4).translate(.095, 0, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (1 - a.getX(i) / .2)); return g; };
  const flagM = new THREE.MeshStandardMaterial({ color: '#ec4312', roughness: .7, side: THREE.DoubleSide }), flags = [];
  for (const [x, y] of [[1116, 226], [1116, 618], [FX, 226], [FX, 618]]) { const [a, b] = lot(x, y), g = pennant(), m = new THREE.Mesh(g, flagM); m.position.copy(pos(a, b, 37)); m.castShadow = true; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .45, 8).translate(0, -.16, 0), std('#f4f7f1', .4)); pole.castShadow = true; const f = new THREE.Group(); f.position.copy(m.position); m.position.set(0, 0, 0); f.add(m, pole); f.userData.base = Float32Array.from(g.attributes.position.array); f.userData.g = g; land.add(f); flags.push(f); }

  // houses and barns: gabled blocks with overhanging roofs
  const plaster = std('#f3f3ea', .75), slate = std('#1b3a40', .6);
  const barn = (x, y, w, d, h, r) => { const [a, b] = lot(x, y), g = new THREE.Group(), q = new THREE.Shape(), e = .4, hw = w / 2 - e, rh = w * .34; q.moveTo(-hw, 0); q.lineTo(hw, 0); q.lineTo(hw, h); q.lineTo(0, h + rh); q.lineTo(-hw, h); q.closePath();
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: d - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 2 }).translate(0, 0, -d / 2 + e), plaster); g.add(body); const L = Math.hypot(w / 2, rh) + 2.4, an = Math.atan2(rh, w / 2);
    for (const k of [-1, 1]) { const rf = new THREE.Mesh(box(L, 1.5, d + 4, .3).scale(100, 100, 100), slate); rf.position.set(k * (w / 4 + .9), h + rh / 2 + .1, 0); rf.rotation.z = -k * an; g.add(rf); }
    const door = new THREE.Mesh(box(w * .3, h * .7, .8, .2).scale(100, 100, 100), slate); door.position.set(0, 0, d / 2); g.add(door);
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); g.scale.setScalar(.01); g.position.copy(pos(a, b, -.8)); g.rotation.y = r; land.add(g); return g; };
  const barns = [barn(948, 494, 15, 24, 8, 1.3), barn(975, 489, 11, 15, 6, -.2), barn(1252, 534, 15, 25, 8, 1.45), barn(1277, 540, 10, 13, 6, .1)];

  // conifers, thick on the slopes and thin in the lots
  const cone = []; { const tiers = 4; let y = 1.6; cone.push([0, 0], [.55, 0], [.5, 1.6]); for (let i = 0; i < tiers; i++) { const r = 3.8 - i * .85; cone.push([r, y], [r * .3, y + 2.7]); y += 2.3; } cone.push([0, y + 1.6]); }
  const treeG = new THREE.LatheGeometry(cone.map(([x, y]) => new THREE.Vector2(x / 100, y / 100)), 5).toNonIndexed(); treeG.computeVertexNormals();
  let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, trees = [], max = small ? 420 : 740; const patchN = (x, y) => Math.sin(x / 41 + 2) * Math.sin(y / 53 + 1) + .6 * Math.sin(x / 19 + y / 23);
  for (let i = 0; i < 26000 && trees.length < max; i++) { const x = 640 + rnd() * 1110, y = -170 + rnd() * 1020, h = hAt(x, y); if (h < 4 || h > 125) continue; const sl = Math.hypot(hAt(x + 5, y) - hAt(x - 5, y), hAt(x, y + 5) - hAt(x, y - 5)) / 10; if (sl > .85) continue;
    const a = x - 1115, b = y - 420, lx = 1115 + a * ct + b * st, ly = 420 - a * st + b * ct, inside = lx > 756 && lx < 1500 && ly > 232 && ly < 606; let ck = 1e9; for (let k = 0; k < 300; k += 4) ck = Math.min(ck, Math.hypot(creek[k][0] - x, creek[k][1] - y)); if (ck < 13) continue;
    const pn = patchN(x, y) + (ck < 34 ? .75 : 0); if (inside ? pn < 1.15 || (lx > 1096 && lx < 1172) || ly < 350 || lx < 812 || Math.hypot(lx - 960, ly - 495) < 34 : pn < .25) continue; if (ly > 225 && ly < 256 && lx > 860 && lx < 1370) continue;
    trees.push({ p: pos(x, y, -.6), ry: rnd() * 6, rx: (rnd() - .5) * .07, s: .95 + rnd() * .8, t: rnd() }); }
  const wood2 = inst(treeG, std('#3f7360', .85), trees); { const c = new THREE.Color(); trees.forEach((t, i) => wood2.setColorAt(i, c.setHSL(.40 + .05 * (t.t - .5), .3, .15 + .11 * ((t.t * 7) % 1)))); wood2.material.color.set('#fff'); }

  /* light */
  const sun = new THREE.DirectionalLight('#fff0da', 3.1); sun.position.set(-8.6, 6.2, -5.4); sun.target.position.set(.6, 0, .2); sun.castShadow = true; const q = sun.shadow; q.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(q.camera, { left: -7.6, right: 7.6, top: 6.6, bottom: -6.6, near: 1, far: 26 }); q.bias = -.0004; q.normalBias = .012; q.radius = 3; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#cfe2ee', '#4f6a5c', .5)); const fill = new THREE.DirectionalLight('#9fd0d8', .5); fill.position.set(6, 4, 7); scene.add(fill);
  renderer.shadowMap.autoUpdate = false;

  /* state: 0..1 for each step of the opening */
  const S = { rise: reduced ? 1 : 0, deed: reduced ? 1 : 0, fence: reduced ? 1 : 0, strip: reduced ? 1 : 0, tree: reduced ? 1 : 0, yaw: 0, tilt: 0 };
  const back = (t) => { t = clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };
  const total = blade.attributes.position.count;
  function apply() {
    land.scale.y = Math.max(S.rise * 1.22, .002); U.uStrip.value = S.strip * 345;
    grow(wood2, (l) => back(S.tree * 1.7 - l.t * .7)); grow(fence, (l) => back(S.fence * 2.4 - l.t * 1.4)); wires.forEach((w) => w.geometry.setDrawRange(0, Math.floor(180 * clamp(S.fence * 1.35 - .3)) * 30));
    deed.geometry.setDrawRange(0, Math.floor(total * S.deed / 30) * 30); grow(pin, (l) => back(S.deed * 2 - l.t)); const k = back(S.rise * 2.5 - 1.5); grow(stones, () => k); grow(caps, () => k);
    flags.forEach((f, i) => f.scale.setScalar(Math.max(back((i < 2 ? S.deed : S.fence) * 2.4 - (i % 2 ? 1.4 : 0)), .001))); barns.forEach((b) => b.scale.setScalar(.01 * Math.max(k, .001)));
    renderer.shadowMap.needsUpdate = true; s.invalidate();
  }

  /* view */
  const T = new THREE.Vector3(.15, .15, .1), view = { yaw: -.1, pitch: .86, dist: 17.6, x: .775, y: .46 }; let cw = 1, chh = 1; const anchors = {};
  s.onResize((w, h) => { cw = w; chh = h; if (w < 1020) Object.assign(view, { yaw: -.06, pitch: w < 760 ? .88 : .8, dist: Math.max(w < 760 ? 15 : 13, 6.4 / (w / h) / .4617 * 1.02), x: w < 760 ? .43 : .54, y: .5 }); else { const a = w / h; Object.assign(view, { yaw: -.12, pitch: .75, dist: a > 1.6 ? 16.6  : 17 * Math.min(1.35, 1.76 / a), x: a > 1.6 ? .775 : .72, y: a > 1.6 ? .425 : .58 }); } place(); });
  function place() { const yaw = view.yaw + S.yaw, p = clamp(view.pitch + S.tilt, .5, 1.45), d = view.dist; camera.position.set(T.x + Math.sin(yaw) * Math.cos(p) * d, T.y + Math.sin(p) * d, T.z + Math.cos(yaw) * Math.cos(p) * d); camera.lookAt(T); camera.setViewOffset(cw, chh, -(view.x - .5) * cw, -(view.y - .5) * chh, cw, chh); camera.updateMatrixWorld(); }
  const A = { deed: (() => { const [a, b] = lot(1116, 270); return pos(a, b, 5); })(), fence: (() => { const [a, b] = lot(FX, 540); return pos(a, b, 12); })(), strip: (() => { const [a, b] = lot(1134, 425); return pos(a, b, 1); })() }, v = new THREE.Vector3();
  s.where = (k) => { v.copy(A[k]); v.y *= land.scale.y; v.project(camera); return [(v.x * .5 + .5) * cw, (-v.y * .5 + .5) * chh]; };

  s.onFrame((dt) => { U.uTime.value = reduced ? 4 : U.uTime.value + dt; place(); if (reduced) return false;
    for (const f of flags) { const g = f.userData.g, a = g.attributes.position, b = f.userData.base, t = U.uTime.value * 5; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, Math.sin(x * 26 - t + f.position.z) * .022 * (x / .2)); } a.needsUpdate = true; }
    s.moved?.(); return true; });
  apply();
  return Object.assign(s, { S, apply, sun });
}
