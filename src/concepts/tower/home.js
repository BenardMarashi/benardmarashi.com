// One apartment: the drawn plan, then walls, furniture room by room, then the baked light.
import {
  BufferAttribute, BufferGeometry, Color, CubeCamera, DataArrayTexture, DoubleSide, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix3, Mesh,
  RepeatWrapping, RGBAFormat, ShaderMaterial, SRGBColorSpace, Texture, UnsignedByteType, Vector3, Vector4, WebGLCubeRenderTarget,
} from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import slots from './slots.json';
import { FINISHES, PLATE } from './data.js';
import { U } from './world.js';
import { sq } from '../lang.js';

const plans = { one: () => import('./plan-one.json'), three: () => import('./plan-three.json'), pent: () => import('./plan-pent.json') };
const files = new Map();
const once = (k, f) => { if (!files.has(k)) files.set(k, f().catch((e) => { files.delete(k); throw e; })); return files.get(k); };
const ROOMS = { 'Living and dining': 'Ndenja dhe ngrënia', Kitchen: 'Kuzhina', Bedroom: 'Dhoma e gjumit', Bathroom: 'Banjo', 'Dressing room': 'Garderoba', Hall: 'Holli', Terrace: 'Tarraca', Dining: 'Ngrënia', 'Dining room': 'Dhoma e ngrënies', 'Family bathroom': 'Banjo e familjes', 'Gallery hall': 'Holli galeri', Laundry: 'Lavanderia', 'Living room': 'Dhoma e ndenjes', 'Main bathroom': 'Banjo kryesore', 'Main bedroom': 'Dhoma kryesore', 'Second bedroom': 'Dhoma e dytë', Study: 'Studioja', 'Guest bathroom': 'Banjo e miqve', Library: 'Biblioteka', 'Lift hall': 'Holli i ashensorit', Passage: 'Korridori' };
export const getPlan = (t) => once('p' + t, () => plans[t]().then((m) => sq ? { ...m.default, rooms: m.default.rooms.map((r) => ({ ...r, label: ROOMS[r.label] || r.label })) } : m.default));
const TYPED = { int16: Int16Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array, uint32: Uint32Array };
const getMesh = (t, part) => once(t + part, async () => {
  const res = await fetch(`/work/models/tower-${t}-${part}.gz.glb`); if (!res.ok) throw new Error('missing ' + part);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); await MeshoptDecoder.ready;
  const n = new DataView(buf).getUint32(0, true), hd = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = {};
  for (const h of hd) { const o = new Uint8Array(h.n * h.s); MeshoptDecoder.decodeGltfBuffer(o, h.n, h.s, new Uint8Array(buf, 4 + n + h.o, h.l), h.m, h.f); out[h.k] = h.k === 'index' ? new Uint32Array(o.buffer) : new TYPED[h.t](o.buffer); }
  return out;
});
const getPic = (n) => once(n, async () => { const r = await fetch(`/work/tower-tex-${n}.webp`); if (!r.ok) throw new Error('missing ' + n); return createImageBitmap(await r.blob(), { imageOrientation: 'none', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); });
export const prefetch = (t, eve) => { getPlan(t); getMesh(t, 'shell'); getPic(`${t}-${eve ? 'eve' : 'day'}-s`); };

let materials;
export function materialStrip(renderer, small) {
  return (materials ||= getPic('materials').then(async (bmp) => {
    const L = 12, s = small ? 512 : 1024, src = bmp.width, cv = document.createElement('canvas'); cv.width = s; cv.height = s; const c = cv.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(s * s * 4 * L);
    for (let i = 0; i < L; i++) { c.drawImage(bmp, 0, i * src, src, src, 0, 0, s, s); data.set(c.getImageData(0, 0, s, s).data, i * s * s * 4); if (i % 3 === 2) await new Promise((r) => setTimeout(r)); }
    bmp.close(); files.delete('materials'); const t = new DataArrayTexture(data, s, s, L); t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); t.image.data = null; return t;
  }));
}
function lightmap(bmp) { const t = new Texture(bmp); t.flipY = false; t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; }

const NS = slots.slots.length;
const VERT = /* glsl */ `
uniform vec4 uSlotA[${NS}], uSlotB[${NS}]; uniform vec4 uSlotE[${NS}]; uniform float uWall, uRise, uLit, uFloor; uniform vec3 uFrom;
attribute vec4 pos, nrm; attribute vec2 tuv; varying vec3 w, n, L0, L1, tint; varying vec2 u; varying vec4 mat; varying float lit, dev, em; flat varying float layer;
#ifdef SHELL
attribute vec2 luv; attribute vec4 info; varying vec2 lu; flat varying float flag;
#else
attribute vec4 day, eve;
#endif
float spring(float t){ t = clamp(t,0.,1.); return 1.-pow(1.-t,3.)*(1.-1.1*t); }
void main(){ vec3 p = pos.xyz*(32767./2000.); int s = int(nrm.w*127.+.5); vec4 a = uSlotA[s], b = uSlotB[s]; layer = a.w; tint = a.rgb; mat = vec4(b.xyz, float(s)); float g, order;
#ifdef SHELL
  lu = luv; flag = floor(info.y*255.+.5); order = clamp(length(p.xz-uFrom.xz)/15.,0.,1.); g = spring((uWall-order*.55)/.45); L0 = L1 = vec3(1.);
#else
  L0 = day.rgb*day.rgb*4.; L1 = eve.rgb*eve.rgb*4.; order = pos.w; tint *= eve.a*2.55; g = spring((uRise-order*.86)/.14);
#endif
  if(p.y > 0.) p.y *= g; lit = clamp(uLit*1.35-order*.35,0.,1.); dev = clamp(uFloor*1.5-clamp(length(p.xz-uFrom.xz)/15.,0.,1.)*.5,0.,1.); u = tuv*(32767./1500.); em = uSlotE[s].x;
  vec4 q = modelMatrix*vec4(p,1.); w = q.xyz; n = mat3(modelMatrix)*nrm.xyz; gl_Position = projectionMatrix*viewMatrix*q; if(g <= .001 && p.y >= 0.
#ifdef SHELL
   && flag > .5
#endif
  ) gl_Position = vec4(2.,2.,2.,1.); }`;
const FRAG = /* glsl */ `
precision highp sampler2DArray; uniform sampler2DArray uMat; uniform vec3 uGradeA, uGradeG; uniform float uDusk, uEve, uGain, uProbeOn, uHasMat, uMax; uniform samplerCube uSky, uProbe; uniform vec3 uBox0, uBox1, uProbeAt; uniform vec4 uSlotE[${NS}];
varying vec3 w, n, L0, L1, tint; varying vec2 u; varying vec4 mat; varying float lit, dev, em; flat varying float layer;
#ifdef SHELL
uniform sampler2D uDay, uNight; varying vec2 lu; flat varying float flag;
#endif
vec3 probe(vec3 r, float l){ vec3 t = max((uBox1-w)/r, (uBox0-w)/r); float k = min(min(t.x,t.y),t.z); vec3 d = w + r*k - uProbeAt; return textureLod(uProbe, d, l).rgb; }
void main(){ vec3 N = normalize(n), V = normalize(w-cameraPosition); vec3 a = tint; if(uHasMat > .5) a *= texture(uMat, vec3(u, layer)).rgb; else a *= .8; vec3 l;
#ifdef SHELL
  if(flag > 2.5){ vec3 c = tint*mix(1.25,.5,uEve); gl_FragColor = vec4(c,1.); ${OUTC()} return; }
  if(flag < .5) a = mix(vec3(.012,.046,.12), a, smoothstep(0.,1.,dev));
  l = mix(texture2D(uDay,lu).rgb, texture2D(uNight,lu).rgb, uEve)*4.; if(flag < .5) l = mix(vec3(1.), l, dev*lit);
#else
  l = mix(L0,L1,uEve);
#endif
  // before the light arrives everything stands there as pale card
  vec3 clay = vec3(.80,.82,.84)*(.62+.38*N.y*.5+.12*N.x); float s = lit;
#ifdef SHELL
  if(flag > .5) { a = mix(vec3(.82), a, s); l = mix(clay, l, s); }
#else
  a = mix(mix(vec3(.82), a, .35), a, s); l = mix(clay, l, s);
#endif
  float rough = mat.x, metal = mat.y, nv = clamp(-dot(N,V),0.,1.); vec3 r = reflect(V,N); float gl = 1.-rough; vec3 F = mix(vec3(.04), a, metal); F += (max(vec3(gl),F)-F)*pow(1.-nv,5.);
  vec3 env = uProbeOn > .5 ? probe(r, rough*6.5) : textureLod(uSky, r, 3.+rough*4.).rgb*.55; float occ = uProbeOn > .5 ? clamp(dot(l,vec3(.5))+.25,0.,1.) : clamp(dot(l,vec3(.45)),.05,1.);
  vec3 c = a*l*(1.-metal)*uGain + env*F*occ*(gl*.9+.1)*s; c += tint*em*(uProbeOn > .5 ? 1. : 1.25)*s;
  gl_FragColor = vec4(c,1.); ${OUTC()}
  vec3 q = uGradeA*pow(gl_FragColor.rgb, uGradeG); float lu_ = dot(gl_FragColor.rgb, vec3(.3,.5,.2));
  if(layer > 8.5 && layer < 9.5) q *= tint.g > tint.r*1.1 ? vec3(.62,.5,.6) : vec3(.77,.745,.70); // painted walls sit deeper than the furniture
  else if(layer > .5 && layer < 1.5) q = mix(vec3(dot(q,vec3(.4,.45,.15))), q, .84)*vec3(1.13,1.02,1.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, min(q, 1.), uDusk*(1.-smoothstep(.84,.98,lu_))*(1.-clamp(em*4.,0.,1.))); }`; // towards the tones of the rendered picture of this room
function OUTC() { return '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'; }

const LINE_V = /* glsl */ `attribute vec3 k; uniform float uDraw; varying float v; varying float a; void main(){ v = k.x; a = k.y; float g = clamp((uDraw-k.x*.75)/.25,0.,1.); vec3 p = position + normal*(k.z*(1.-g)); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); if(g <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`;
const LINE_F = /* glsl */ `uniform float uFade, uEve; varying float v, a; void main(){ float al = a*uFade; if(al < .004) discard; gl_FragColor = vec4(vec3(.86,.94,1.)*mix(1.,.8,uEve), al);
#include <colorspace_fragment>
}`;

/** ribbons on the slab; `draw` grows every stroke from its own start */
function strokes(plan) {
  const P = [], N = [], K = [], I = []; let n = 0; const from = entry(plan);
  const line = (a, b, w = 0.03, al = 1) => {
    if (Math.hypot(a[0] - from[0], a[1] - from[1]) > Math.hypot(b[0] - from[0], b[1] - from[1])) [a, b] = [b, a];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.01) return; const nx = (-dy / L) * w * 0.5, ny = (dx / L) * w * 0.5, o = Math.min(1, Math.hypot(a[0] - from[0], a[1] - from[1]) / 17);
    for (const [q, s, e] of [[a, 1, 0], [a, -1, 0], [b, -1, 1], [b, 1, 1]]) { P.push(q[0] + nx * s, 0, q[1] + ny * s); N.push((-dx / L), 0, (-dy / L)); K.push(o, al, e ? L : 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
  };
  const loop = (q, w, al) => q.forEach((p, i) => line(p, q[(i + 1) % q.length], w, al));
  for (const r of plan.rooms) if (r.poly) loop(r.poly, 0.05, 1); loop(plan.outline, 0.07, 1); for (const t of plan.terr) loop(t, 0.035, 0.7);
  for (const o of plan.ops) {
    const at = (s, t) => (o.ax === 'x' ? [o.p + t, s] : [s, o.p + t]);
    if (o.k === 'win' || o.k === 'slide') for (const t of [-0.04, 0.04]) line(at(o.a, t), at(o.b, t), 0.025, 0.9); else if (o.k === 'door') { const w = o.b - o.a, h = o.d[0] ? o.b : o.a, e = o.d[0] ? -1 : 1, s = o.d[1] * (o.ax === 'x' ? -1 : 1) * (o.ax === 'x' ? 1 : 1); let q = at(h + e * w, 0); for (let i = 1; i <= 9; i++) { const f = (i / 9) * Math.PI * 0.5, p = at(h + e * w * Math.cos(f), s * w * Math.sin(f)); line(q, p, 0.02, 0.6); q = p; } line(at(h, 0), q, 0.03, 0.9); }
  }
  for (const f of plan.foot) { if (f.k === 'round') { const xs = f.p.map((p) => p[0]), ys = f.p.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, R = Math.hypot(f.p[1][0] - f.p[0][0], f.p[1][1] - f.p[0][1]) / 2; let q = [cx + R, cy]; for (let i = 1; i <= 18; i++) { const a = (i / 18) * 6.2832, p = [cx + R * Math.cos(a), cy + R * Math.sin(a)]; line(q, p, 0.02, 0.7); q = p; } } else { loop(f.p, 0.02, f.k === 'rug' ? 0.35 : 0.75); if (f.k === 'bed') { const m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; line(m(f.p[0], f.p[3], 0.3), m(f.p[1], f.p[2], 0.3), 0.02, 0.6); } if (f.k === 'store' || f.k === 'shower') line(f.p[0], f.p[2], 0.015, 0.5); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('k', new BufferAttribute(new Float32Array(K), 3)); g.setIndex(I); return g;
}
export function entry(plan) { const o = plan.ops.find((q) => q.r[0] === 'out'); return o.ax === 'x' ? [o.p, (o.a + o.b) / 2] : [(o.a + o.b) / 2, o.p]; }

const V3 = (a) => new Vector3(...a);
export async function createHome(home, renderer, small, wake) {
  const t = home.type, plan = await getPlan(t), g = new Group(), dead = []; let gone = false; const keep = (o) => { dead.push(o); return o; };
  g.scale.set(home.mx, 1, home.mz);
  const A = [], B = [], E = [], fin = FINISHES[home.finish].set;
  slots.slots.forEach((s, i) => { const c = new Color(fin[slots.names[i]] || s.c); A.push(new Vector4(c.r, c.g, c.b, s.l)); B.push(new Vector4(s.r, s.m, 0, 0)); E.push(new Vector4(s.e[0], 0, 0, 0)); });
  const from = entry(plan), blank = keep(new Texture()), u = {
    uEve: U.uEve, uDusk: U.uDusk, uGradeA: { value: new Vector3(1, 1, 1) }, uGradeG: { value: new Vector3(1, 1, 1) }, uSky: U.uSky, uSlotA: { value: A }, uSlotB: { value: B }, uSlotE: { value: E }, uWall: { value: 0 }, uRise: { value: 0 }, uLit: { value: 0 }, uFloor: { value: 0 }, uFrom: { value: new Vector3(from[0], 0, from[1]) },
    uMat: { value: null }, uHasMat: { value: 0 }, uGain: { value: 1 }, uProbeOn: { value: 0 }, uProbe: { value: null }, uBox0: { value: new Vector3() }, uBox1: { value: new Vector3() }, uProbeAt: { value: new Vector3() }, uDay: { value: blank }, uNight: { value: blank }, uMax: { value: 0 },
  };
  const lu = { uDraw: { value: 0 }, uFade: { value: 1 }, uEve: U.uEve };
  // blueprint slab, our own strokes and the neighbours'
  const [W, D] = PLATE, pent = t === 'pent', z1 = D / 2 + (pent ? 1.6 : 0);
  const slab = new Group(), pm = keep(new ShaderMaterial({ uniforms: { uEve: U.uEve, uSky: U.uSky, uGrow: { value: 0 } }, vertexShader: 'varying vec3 p,n; void main(){ p = position; n = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p,n; uniform float uEve,uGrow; float g(float x,float s){ float f = fwidth(x); return 1.-smoothstep(.012,.012+f*1.3,abs(fract(x/s+.5)-.5)*s); } void main(){ vec3 c = vec3(.012,.046,.12); float l = max(g(p.x,1.),g(p.z,1.))*.05*(1.-smoothstep(.02,.12,fwidth(p.x))); c += l; if(n.y < .5) c = mix(vec3(.62,.58,.52), vec3(.16,.12,.12), uEve)*(.6+.4*n.z*n.z); else c *= mix(1.,.72,uEve); gl_FragColor = vec4(c,1.); ${OUTC()} }` }));
  const slabBox = (x0, x1, y0, y1, a, b) => { const P = [], N = [], I = []; const f = (q, n) => { const o = P.length / 3; q.forEach((v) => { P.push(...v); N.push(...n); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }; f([[x0, y1, b], [x1, y1, b], [x1, y1, a], [x0, y1, a]], [0, 1, 0]); f([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, 1]); f([[x1, y0, a], [x0, y0, a], [x0, y1, a], [x1, y1, a]], [0, 0, -1]); f([[x1, y0, b], [x1, y0, a], [x1, y1, a], [x1, y1, b]], [1, 0, 0]); f([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [-1, 0, 0]); const G = keep(new BufferGeometry()); G.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); G.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); G.setIndex(I); slab.add(new Mesh(G, pm)); };
  slabBox(-W / 2, W / 2, -0.36, -0.05, -D / 2, z1);
  if (!pent) for (const sx of [1, -1]) for (const sz of t === 'one' ? [1, -1] : [1]) { const q = plan.terr[0], xs = q.map((p) => p[0] * sx), zs = q.map((p) => p[1] * sz); slabBox(Math.min(...xs), Math.max(...xs), -0.24, -0.05, Math.min(...zs), Math.max(...zs)); }
  const lg = keep(strokes(plan)), lm = keep(new ShaderMaterial({ uniforms: lu, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthWrite: false, side: DoubleSide })), mine = new Mesh(lg, lm); mine.position.y = 0.014; mine.renderOrder = 2; g.add(mine);
  const nu = { uDraw: lu.uDraw, uFade: { value: 0.34 }, uEve: U.uEve }, nm = keep(new ShaderMaterial({ uniforms: nu, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthWrite: false, side: DoubleSide }));
  if (!pent) for (const mx of [1, -1]) for (const mz of t === 'one' ? [1, -1] : [1]) if (mx !== home.mx || mz !== home.mz) { const m = new Mesh(lg, nm); m.scale.set(mx, 1, mz); m.position.y = -0.03; m.renderOrder = 1; slab.add(m); }
  // glass
  const gp = [], gn = [], gk = [], gi = []; let c = 0; for (const p of plan.panes) { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], L = Math.hypot(dx, dy); for (const [q, z] of [[p.a, p.z[0]], [p.b, p.z[0]], [p.b, p.z[1]], [p.a, p.z[1]]]) { gp.push(q[0], z, q[1]); gn.push(-dy / L, 0, dx / L); gk.push(p.w, p.t === 'win' ? 0 : p.t === 'rail' ? 1 : 2); } gi.push(c, c + 1, c + 2, c, c + 2, c + 3); c += 4; }
  const gg = keep(new BufferGeometry()); gg.setAttribute('position', new BufferAttribute(new Float32Array(gp), 3)); gg.setAttribute('normal', new BufferAttribute(new Float32Array(gn), 3)); gg.setAttribute('k', new BufferAttribute(new Float32Array(gk), 2)); gg.setIndex(gi);
  const glass = new Mesh(gg, keep(new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: 'attribute vec2 k; uniform float uRise; varying vec3 w,n; varying float o; varying float ty; void main(){ o = clamp((uRise-k.x*.86)/.14,0.,1.); ty = k.y; vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; n = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*q; }', fragmentShader: `uniform samplerCube uSky,uProbe; uniform float uEve,uProbeOn,uLit; uniform vec3 uBox0,uBox1,uProbeAt; varying vec3 w,n; varying float o,ty; vec3 probe(vec3 r){ vec3 t = max((uBox1-w)/r,(uBox0-w)/r); float k = min(min(t.x,t.y),t.z); return textureLod(uProbe, w+r*k-uProbeAt, 1.).rgb; } void main(){ vec3 V = normalize(w-cameraPosition), N = normalize(n); float f = pow(1.-abs(dot(V,N)),5.); f = .05+.95*f; vec3 r = reflect(V,N), c = uProbeOn > .5 && ty < .5 ? probe(r) : textureLod(uSky,vec3(r.x,abs(r.y),r.z),2.).rgb*.9; float al = ty > .5 ? f*.6+.05 : f*mix(.7,.95,uEve)+.015; if(ty > .5) c = mix(c, vec3(.75,.88,.86)*mix(.9,.25,uEve), .3); gl_FragColor = vec4(c, al*o*uLit); ${OUTC()} }` }))); glass.renderOrder = 5; glass.frustumCulled = false; g.add(glass);

  const parts = {}, mk = (d, shell) => {
    const G = keep(new BufferGeometry()), at = (n, a, s, norm = true) => G.setAttribute(n, new BufferAttribute(a, s, norm)); at('pos', d.pos, 4); at('nrm', d.nrm, 4); at('tuv', d.uv, 2); if (shell) { at('luv', d.luv, 2); at('info', d.info, 4); } else { at('day', d.day, 4); at('eve', d.eve, 4); } G.setIndex(new BufferAttribute(d.index, 1)); G.setAttribute('position', G.attributes.pos);
    const m = new Mesh(G, keep(new ShaderMaterial({ uniforms: u, defines: shell ? { SHELL: 1 } : {}, vertexShader: VERT, fragmentShader: FRAG }))); m.frustumCulled = false; g.add(m); return m;
  };
  const night = (v) => (+v > 0.5 ? 'eve' : 'day'), pics = {};
  async function light(which, full) { const key = which === 'eve' ? 'uNight' : 'uDay', rank = full ? 2 : 1; if ((pics[key] || 0) >= rank) return; const b = await getPic(`${t}-${which}${full ? '' : '-s'}`); if (gone || (pics[key] || 0) >= rank) return; const x = lightmap(b); renderer.initTexture(x); if (u[key].value !== blank) u[key].value.dispose(); u[key].value = x; pics[key] = rank; wake(); }
  let probeRT = null, probeCam = null;
  const api = {
    home, plan, group: g, slab, u, lines: lu, pics, tris: 0, entry: from,
    setEve(v) { slots.slots.forEach((s, i) => { E[i].x = s.e[0] + (s.e[1] - s.e[0]) * v; }); },
    light: (v, full = true) => light(night(v), full),
    ready: (v) => !!pics[v ? 'uNight' : 'uDay'],
    async walls(eve) { const [d] = await Promise.all([getMesh(t, 'shell'), light(night(eve ? 1 : 0), false)]); if (gone) return; parts.shell = mk(d, true); api.tris += d.index.length / 3; wake(); },
    async furnish() { const [d, m] = await Promise.all([getMesh(t, 'furn'), materialStrip(renderer, small)]); if (gone) return; u.uMat.value = m; u.uHasMat.value = 1; parts.furn = mk(d, false); api.tris += d.index.length / 3; await renderer.compileAsync(g, api.camera).catch(() => {}); wake(); },
    world: (x, y, z = 0) => new Vector3(x * home.mx, z + g.position.y, y * home.mz),
    /** a small reflection picture taken once from the middle of the room */
    reflect(scene, room) {
      if (!probeRT) { probeRT = new WebGLCubeRenderTarget(small ? 128 : 256, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: LinearSRGBColorSpace }); probeCam = new CubeCamera(0.05, 3000, probeRT); }
      const b = room.box, a = api.world(b[0], b[1], room.id === 'terrace' ? -40 : 0), z = api.world(b[2], b[3], room.id === 'terrace' ? 60 : plan.H), at = api.world((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 1.55); if (room.id === 'terrace') { a.x -= 90; a.z -= 90; z.x += 90; z.z += 90; }
      u.uProbeOn.value = 0; u.uProbe.value = U.uSky.value; probeCam.position.copy(at); const tm = renderer.toneMapping; renderer.toneMapping = 0; glass.visible = false; probeCam.update(renderer, scene); glass.visible = true; renderer.toneMapping = tm;
      u.uProbe.value = probeRT.texture; u.uProbeAt.value.copy(at); u.uBox0.value.set(Math.min(a.x, z.x) - 0.02, a.y - 0.02, Math.min(a.z, z.z) - 0.02); u.uBox1.value.set(Math.max(a.x, z.x) + 0.02, z.y + 0.02, Math.max(a.z, z.z) + 0.02); u.uProbeOn.value = 1;
    },
    dispose() { gone = true; g.removeFromParent(); slab.removeFromParent(); dead.forEach((d) => d.dispose()); for (const k of ['uDay', 'uNight']) u[k].value?.dispose?.(); probeRT?.dispose(); },
  };
  api.dress = (h) => { const f = FINISHES[h.finish].set; slots.slots.forEach((s, i) => { const c = new Color(f[slots.names[i]] || s.c); A[i].set(c.r, c.g, c.b, s.l); }); };
  api.setEve(U.uEve.value); return api;
}
