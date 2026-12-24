// Sky, river city and the tower itself. Everything here is generated, nothing is downloaded.
import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CubeCamera, DataTexture, FloatType, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLCubeRenderTarget, DataUtils, LinearSRGBColorSpace, DoubleSide,
} from 'three';
import { CORE, LAST, LOW, MID, PENT_PITCH, PITCH, PLATE, ROOF, TOP, baseY } from './data.js';

export const SUN = new Vector3(0.62, 0.5, 0.7).normalize();
const lin = (h) => new Color(h);
export const U = {
  uEve: { value: 0 }, uSky: { value: null }, uSun: { value: SUN }, uSunC: { value: new Color(2.5, 1.9, 1.28) }, uHeight: { value: null }, uGround: { value: null },
  uDusk: { value: 0 }, // 1 inside a room in the evening: the sky and the city take the light of the rendered rooms
  uHaze: { value: 1 }, uFocus: { value: 0 }, uFocusY: { value: 0 },
};
const COMMON = /* glsl */ `
uniform float uEve, uDusk, uHaze, uFocus, uFocusY; uniform samplerCube uSky; uniform vec3 uSun, uSunC; uniform sampler2D uHeight;
vec3 sky(vec3 d, float l) {
  vec3 c = textureLod(uSky, d, l).rgb; if (uDusk <= 0.) return c;
  float y = max(d.y, 0.), t = max(dot(normalize(vec3(d.x, .001, d.z)), vec3(-.933, 0., .36)), 0.), k = dot(c, vec3(.33)) / max(dot(textureLod(uSky, d, 5.5).rgb, vec3(.33)), .01);
  vec3 e = mix(mix(vec3(.38,.30,.345), vec3(.33,.385,.56), smoothstep(0., .13, y)), vec3(.47,.53,.70), smoothstep(.1, .5, y)); e += vec3(.42,.37,.27) * pow(t, 1.6) * exp(-y * 1.6);
  return mix(c, e * mix(1., clamp(k, .6, 1.5), .3), uDusk);
}
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 haze(vec3 c, vec3 w) {
  vec3 v = w - cameraPosition; float d = length(v); v /= d; float hm = .5 * (w.y + cameraPosition.y);
  float f = 1. - exp(-d * .00036 * mix(1., .72, uEve) * uHaze * mix(1.25, .7, clamp(hm / 160., 0., 1.)) * (1. + .9 * uDusk));
  vec3 a = sky(normalize(vec3(v.x, .035 + max(v.y, 0.) * .5, v.z)), 3.5); c = mix(c, a, f);
  // while a home is open the city steps back behind a veil of its own air
  return mix(c, a * .96 + .02, uFocus * smoothstep(0., 26., uFocusY - w.y) * .62);
}
vec3 ambient(vec3 n) { vec3 up = mix(vec3(.19, .28, .45), mix(vec3(.10, .11, .24), vec3(.17, .175, .24), uDusk), uEve), dn = mix(vec3(.17, .15, .13), vec3(.05, .04, .055), uEve), side = sky(normalize(vec3(n.x, .3, n.z)), 5.5)*.42; return mix(mix(dn, side, clamp(n.y + 1., 0., 1.)), up, clamp(n.y, 0., 1.)); }
vec2 column(vec2 p) { return texture2D(uHeight, p / 2000. + .5).rg; }
float sunlit(vec3 w, vec3 n) { vec2 q = column(w.xz + n.xz * 3.); return smoothstep(-1.5, 2.5, w.y - q.x) * (1. - uEve); }
float open_(vec3 w, vec3 n) { return mix(.36, 1., exp(-max(0., column(w.xz + n.xz * 5.).g - w.y) / 26.)); }
`;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// ------------------------------------------------------------------ sky
export function makeSky(renderer) {
  const rt = new WebGLCubeRenderTarget(768, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: LinearSRGBColorSpace });
  const m = new ShaderMaterial({
    side: BackSide, depthWrite: false, toneMapped: false, uniforms: { uEve: U.uEve, uSun: U.uSun },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `varying vec3 d; uniform float uEve; uniform vec3 uSun;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<6;i++){ s += a*n(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 3.1; a *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 day = mix(vec3(.80,.79,.77), vec3(.44,.62,.82), smoothstep(0., .26, y)); day = mix(day, vec3(.12,.29,.60), smoothstep(.12, .95, y));
        float s = max(dot(v, uSun), 0.); day += vec3(1.,.72,.42)*(.35*pow(s,6.) + 1.6*pow(s,220.)); day += vec3(.22,.10,.02)*pow(max(dot(normalize(v.xz),normalize(uSun.xz)),0.),2.)*exp(-y*6.);
        vec3 g = normalize(vec3(-.93,.0,.36)); float t = max(dot(normalize(vec3(v.x,0.,v.z)), g), 0.);
        vec3 eve = mix(vec3(.25,.17,.26), vec3(.12,.12,.27), smoothstep(0.,.24,y)); eve = mix(eve, vec3(.028,.052,.16), smoothstep(.10,.72,y)); eve += (vec3(1.25,.50,.16)*exp(-y*13.) + vec3(.55,.17,.16)*exp(-y*5.))*pow(t,2.2);
        vec2 p = v.xz/(y+.16); float c = fbm(p*vec2(.55,1.25)+7.), c2 = fbm(p*vec2(1.6,3.4)+c*1.6); float k = smoothstep(.46,.82,c*.72+c2*.34)*smoothstep(.015,.16,y)*(1.-.35*smoothstep(.5,1.,y));
        float lit = fbm(p*vec2(.55,1.25)+7.+uSun.xz*.16); vec3 cd = mix(vec3(.70,.72,.80), vec3(1.12,.99,.86), smoothstep(-.10,.16,c-lit+.05)), ce = mix(vec3(.17,.14,.27), vec3(1.05,.42,.27), pow(t,1.5)*exp(-y*3.2));
        day = mix(day, cd, k*.72); eve = mix(eve, ce, k*.7); vec3 col = mix(day, eve, uEve);
        if(v.y < 0.) col = mix(col, mix(vec3(.42,.42,.42), vec3(.07,.06,.09), uEve), smoothstep(0.,-.12,v.y)); gl_FragColor = vec4(col, 1.); }`,
  });
  const sc = new Scene(); sc.add(new Mesh(new SphereGeometry(50, 48, 24), m));
  const cam = new CubeCamera(1, 100, rt);
  U.uSky.value = rt.texture;
  const update = () => { const t = renderer.toneMapping; renderer.toneMapping = 0; cam.update(renderer, sc); renderer.toneMapping = t; };
  update();
  const dome = new Mesh(new SphereGeometry(2600, 48, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.); gl_Position.z = gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 d; ${COMMON} void main(){ vec3 v = normalize(d); gl_FragColor = vec4(sky(v, 0.), 1.); ${OUT} }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  return { dome, update };
}

// ------------------------------------------------------------------ city
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const riverZ = (x) => 168 + 46 * Math.sin(x / 330 + 0.5) + 14 * Math.sin(x / 120), RIVER = 62;
const WALLS = ['#b7795c', '#c9b79c', '#d9d3c7', '#9d5f4a', '#cbbfae', '#8d8f93', '#e3dccf', '#a98d74'], GLASS = ['#7f9aa6', '#8da7a6', '#6f8597', '#9aa9b0'];

export function makeCity(small) {
  const r = rng(77), P = [], N = [], UV = [], C = [], K = [], I = []; let nv = 0;
  const cells = 1024, HM = new Float32Array(cells * cells), px = (v) => Math.round((v / 2000 + 0.5) * cells);
  const stamp = (x, z, w, d, h) => { for (let j = Math.max(0, px(z - d / 2)); j < Math.min(cells, px(z + d / 2)); j++) for (let i = Math.max(0, px(x - w / 2)); i < Math.min(cells, px(x + w / 2)); i++) HM[j * cells + i] = Math.max(HM[j * cells + i], h); };
  const face = (a, b, c, d, n, u0, u1, v0, v1, col, kind, seed) => { P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...n); C.push(col.r, col.g, col.b); K.push(kind, seed); } UV.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4; };
  function block(x, z, y0, y1, w, d, col, kind, seed, roof) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
    face([a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e], [0, 0, 1], 0, w, y0, y1, col, kind, seed); face([b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c], [0, 0, -1], 0, w, y0, y1, col, kind, seed + 0.13);
    face([b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e], [1, 0, 0], 0, d, y0, y1, col, kind, seed + 0.27); face([a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c], [-1, 0, 0], 0, d, y0, y1, col, kind, seed + 0.41);
    face([a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c], [0, 1, 0], a, b, -e, -c, roof || new Color('#a8a49c').multiplyScalar(0.7 + 0.5 * r()), 3, seed);
  }
  const roofs = ['#8d8a84', '#b9b3a6', '#6f706f', '#a4846a'];
  const trees = [], greens = [];
  const GX = 86, GZ = 70, ST = 17;
  for (let gx = -11; gx <= 11; gx++) for (let gz = -13; gz <= 13; gz++) {
    const cx = gx * GX, cz = gz * GZ - 4, w = GX - ST, d = GZ - ST, rad = Math.hypot(cx, cz); if (rad > 985) continue;
    const rv = Math.abs(cz - riverZ(cx)); if (rv < RIVER + d / 2 + 14 || (Math.abs(riverZ(cx - w / 2) - cz) < RIVER + d / 2 + 6) || (Math.abs(riverZ(cx + w / 2) - cz) < RIVER + d / 2 + 6)) { greens.push([cx, cz, w, d, 1]); for (let i = 0; i < 9; i++) { const tx = cx + (r() - 0.5) * GX, s = r() < 0.5 ? -1 : 1, tz = riverZ(tx) + s * (RIVER + 7 + r() * 16); if (Math.abs(tz - cz) < GZ && Math.hypot(tx, tz) > 24) trees.push([tx, tz, 3 + r() * 2.4]); } continue; }
    if (gx === 0 && gz === 0) { for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = 24 + r() * 15, tx = Math.cos(a) * q * 1.05, tz = Math.sin(a) * q * 0.8; if (Math.abs(tx) > 16 || Math.abs(tz) > 13) trees.push([tx, tz, 2.6 + r() * 1.8]); } continue; }
    if (r() < 0.07 && rad < 700) { greens.push([cx, cz, w, d, 0]); for (let i = 0; i < 26; i++) trees.push([cx + (r() - 0.5) * w * 0.92, cz + (r() - 0.5) * d * 0.92, 3.2 + r() * 3]); continue; }
    // two centres: downtown across the river to the south, and the old mills and offices to the north-west
    const dn = Math.exp(-(((cx + 190) / 230) ** 2 + ((cz - 470) / 210) ** 2)) * 1.05 + Math.exp(-(((cx + 330) / 210) ** 2 + ((cz + 420) / 190) ** 2)) * 0.95 + 0.35 * Math.exp(-(((cx - 420) / 170) ** 2 + ((cz + 260) / 160) ** 2));
    const nx = r() < 0.35 && dn > 0.3 ? 1 : r() < 0.6 ? 2 : 3, nz = r() < 0.4 ? 1 : 2, front = cz > 0 && Math.abs(cx) < 90;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lw = w / nx, ld = d / nz, x = cx - w / 2 + (i + 0.5) * lw, z = cz - d / 2 + (j + 0.5) * ld; let h = 9 + r() * 15 + dn * (24 + 92 * r() * r() + 30 * r()); if (Math.hypot(x, z) < 150) h = Math.min(h, 34 - (front ? 12 : 0)); if (r() < 0.06) { greens.push([x, z, lw - 2, ld - 2, 2]); continue; }
      const glass = h > 48 && r() < 0.62, kind = glass ? 1 : h > 40 ? (r() < 0.5 ? 2 : 0) : r() < 0.75 ? 0 : 2, col = new Color(glass ? GLASS[(r() * 4) | 0] : WALLS[(r() * 8) | 0]).multiplyScalar(0.82 + 0.3 * r()), seed = Math.floor(r() * 900) + 1, bw = lw - 2.5 - (h > 60 ? 6 * r() : 0), bd = ld - 2.5 - (h > 60 ? 6 * r() : 0), roof = new Color(roofs[(r() * 4) | 0]);
      if (h > 58 && r() < 0.7) { const p = 14 + r() * 14, t = 0.62 + 0.22 * r(); block(x, z, 0, p, bw, bd, col, kind, seed, roof); stamp(x, z, bw, bd, p); block(x, z, p, h * 0.82, bw * t, bd * t, col, kind, seed, roof); stamp(x, z, bw * t, bd * t, h * 0.82); block(x, z, h * 0.82, h, bw * t * 0.8, bd * t * 0.78, col, kind, seed, roof); stamp(x, z, bw * t * 0.8, bd * t * 0.78, h); block(x + 1, z, h, h + 5, bw * 0.24, bd * 0.24, new Color('#8b8a86'), 3, seed); if (h > 130) block(x, z, h, h + 34, 1.1, 1.1, new Color('#77777a'), 3, seed); }
      else {
        block(x, z, 0, h, bw, bd, col, kind, seed, roof); stamp(x, z, bw, bd, h);
        if (r() < 0.8) block(x + (r() - 0.5) * bw * 0.4, z + (r() - 0.5) * bd * 0.4, h, h + 2.6 + r() * 1.6, bw * (0.16 + 0.2 * r()), bd * (0.16 + 0.2 * r()), new Color('#96928a'), 3, seed);
        if (h < 34 && r() < 0.5) block(x + (r() - 0.5) * bw * 0.6, z + (r() - 0.5) * bd * 0.6, h, h + 1.5, 3, 2.2, new Color('#b8b6b0'), 3, seed);
      }
    }
  }
  // three gold bridges
  const gold = new Color('#e7a51f');
  for (const bx of [-258, 129, 473]) {
    const zc = riverZ(bx), L = RIVER + 26, n = 26; block(bx, zc, 8.2, 9.4, 15, L * 2, gold, 4, 1, new Color('#6b6a69'));
    for (const s of [-1, 1]) {
      block(bx + s * 7.8, zc - L * 0.46, 0, 30, 1.8, 2.6, gold, 4, 1, gold); block(bx + s * 7.8, zc + L * 0.46, 0, 30, 1.8, 2.6, gold, 4, 1, gold); block(bx + s * 7.8, zc, 9.4, 10.6, 0.5, L * 2, gold, 4, 1, gold);
      const at = (t) => { const a = Math.abs(t); return a < 0.46 ? 12.5 + 17 * (a / 0.46) ** 2 : 29.5 - 19.5 * ((a - 0.46) / 0.54); };
      for (let i = 0; i < n * 2; i++) { const t0 = i / n - 1, t1 = (i + 1) / n - 1, y0 = at(t0), y1 = at(t1), x = bx + s * 7.8; for (const q of [-0.45, 0.45]) face([x + q, y0, zc + t0 * L], [x + q, y1, zc + t1 * L], [x + q, y1 + 1.1, zc + t1 * L], [x + q, y0 + 1.1, zc + t0 * L], [Math.sign(q), 0, 0], 0, 1, 0, 1, gold, 4, 1); face([x - 0.45, y0 + 1.1, zc + t0 * L], [x + 0.45, y0 + 1.1, zc + t0 * L], [x + 0.45, y1 + 1.1, zc + t1 * L], [x - 0.45, y1 + 1.1, zc + t1 * L], [0, 1, 0], 0, 1, 0, 1, gold, 4, 1); if (i % 2) block(x, zc + t0 * L, 9.4, y0 + 0.2, 0.28, 0.28, gold, 4, 1, gold); }
    }
    for (const s of [-1, 1]) block(bx, zc + s * L * 0.46, 0, 8.4, 17, 5, new Color('#b9b1a2'), 4, 1);
  }
  stamp(0, 0, 24, 16, ROOF);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(N.map((v) => v * 127)), 3, true)); g.setAttribute('uv', new BufferAttribute(new Float32Array(UV), 2));
  g.setAttribute('tint', new BufferAttribute(new Uint8Array(C.map((v) => Math.min(255, Math.sqrt(v) * 255))), 3, true)); g.setAttribute('kind', new BufferAttribute(new Float32Array(K), 2)); g.setIndex(new BufferAttribute(new Uint32Array(I), 1));

  // height below which each spot of the city is in shadow, swept once along the sun; and a blurred skyline for open sky
  const S = Float32Array.from(HM), tan = SUN.y / Math.hypot(SUN.x, SUN.z), sx = SUN.x / Math.max(Math.abs(SUN.x), Math.abs(SUN.z)), sz = SUN.z / Math.max(Math.abs(SUN.x), Math.abs(SUN.z)), step = Math.hypot(sx, sz) * (2000 / cells) * tan;
  for (let j = cells - 1; j >= 0; j--) for (let i = cells - 1; i >= 0; i--) { const x = i + sx, y = j + sz, x0 = Math.floor(x), y0 = Math.floor(y); if (x0 + 1 >= cells || y0 + 1 >= cells) continue; const fx = x - x0, fy = y - y0, a = S[y0 * cells + x0] * (1 - fx) * (1 - fy) + S[y0 * cells + x0 + 1] * fx * (1 - fy) + S[(y0 + 1) * cells + x0] * (1 - fx) * fy + S[(y0 + 1) * cells + x0 + 1] * fx * fy; S[j * cells + i] = Math.max(HM[j * cells + i], a - step); }
  let B = Float32Array.from(HM); for (let j = px(-10); j < px(10); j++) for (let i = px(-14); i < px(14); i++) B[j * cells + i] = 24;
  for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const T = new Float32Array(cells * cells), R = 9; for (let a = 0; a < cells; a++) { let s = 0; const id = (k) => (dx ? a * cells + k : k * cells + a); for (let k = -R; k < cells; k++) { if (k + R < cells) s += B[id(k + R)]; if (k - R - 1 >= 0) s -= B[id(k - R - 1)]; if (k >= 0) T[id(k)] = s / (2 * R + 1); } } B = T; }
  const D = new Uint16Array(cells * cells * 4); for (let i = 0; i < cells * cells; i++) { D[i * 4] = DataUtils.toHalfFloat(S[i]); D[i * 4 + 1] = DataUtils.toHalfFloat(B[i]); }
  const ht = new DataTexture(D, cells, cells, RGBAFormat, HalfFloatType); ht.minFilter = ht.magFilter = LinearFilter; ht.needsUpdate = true; U.uHeight.value = ht;

  // ground picture: blocks, streets, parks, river. alpha: street light
  const G = small ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = cv.height = G; const c = cv.getContext('2d'), k = G / 2000, X = (v) => (v + 1000) * k;
  c.fillStyle = '#5c5a58'; c.fillRect(0, 0, G, G);
  for (let gx = -12; gx <= 12; gx++) for (let gz = -14; gz <= 14; gz++) { c.fillStyle = '#a9a398'; c.fillRect(X(gx * GX - (GX - ST) / 2 - 2.5), X(gz * GZ - 4 - (GZ - ST) / 2 - 2.5), (GX - ST + 5) * k, (GZ - ST + 5) * k); }
  c.fillStyle = 'rgba(255,240,200,.35)'; for (let gx = -12; gx <= 12; gx++) for (let z = -1000; z < 1000; z += 7) c.fillRect(X((gx + 0.5) * GX - 0.25), X(z), 0.7 * k, 3 * k);
  for (let gz = -14; gz <= 14; gz++) for (let x = -1000; x < 1000; x += 7) c.fillRect(X(x), X((gz + 0.5) * GZ - 4.25), 3 * k, 0.7 * k);
  for (const [x, z, w, d, t] of greens) { c.fillStyle = t === 2 ? '#98948b' : '#6f8551'; c.fillRect(X(x - w / 2 - (t === 1 ? 9 : 0)), X(z - d / 2 - (t === 1 ? 9 : 0)), (w + (t === 1 ? 18 : 0)) * k, (d + (t === 1 ? 18 : 0)) * k); if (t === 0) { c.strokeStyle = '#c9bd9f'; c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo(X(x - w / 2), X(z - d / 2)); c.lineTo(X(x + w / 2), X(z + d / 2)); c.moveTo(X(x + w / 2), X(z - d / 2)); c.lineTo(X(x - w / 2), X(z + d / 2)); c.stroke(); } if (t === 2) { c.fillStyle = '#d8d8d4'; for (let i = 0; i < 5; i++) c.fillRect(X(x - w / 2 + 3 + i * 3.4), X(z - d / 4), 2 * k, 4.4 * k); } }
  const band = (w, col) => { c.strokeStyle = col; c.lineWidth = w * 2 * k; c.beginPath(); for (let x = -1010; x <= 1010; x += 10) c.lineTo(X(x), X(riverZ(x))); c.stroke(); };
  band(RIVER + 22, '#7b8c5c'); band(RIVER + 9, '#c4b89e'); band(RIVER + 4, '#8d867a'); band(RIVER, '#0000ff');
  for (const bx of [-258, 129, 473]) { c.fillStyle = '#5c5a58'; const zc = riverZ(bx); for (const s of [-1, 1]) c.fillRect(X(bx - 7), X(s < 0 ? zc - RIVER - 34 : zc + RIVER), 14 * k, 34 * k); }
  c.fillStyle = '#c9c1b2'; c.fillRect(X(-34), X(-30), 68 * k, 52 * k); c.fillStyle = '#7d9160'; for (const [a, b, w, d] of [[-31, -27, 16, 46], [15, -27, 16, 46]]) c.fillRect(X(a), X(b), w * k, d * k);
  const gt = new CanvasTexture(cv); gt.anisotropy = 8; gt.generateMipmaps = true; gt.minFilter = LinearMipmapLinearFilter; gt.flipY = false; U.uGround.value = gt; gt.colorSpace = 'srgb';
  const ground = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-2600, 0, 2600, 2600, 0, 2600, 2600, 0, -2600, -2600, 0, -2600]), 3)).setIndex([0, 1, 2, 0, 2, 3]), new ShaderMaterial({
    uniforms: U, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 w; uniform sampler2D uGround; ${COMMON}
      float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h12(i), h12(i+vec2(1,0)), f.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 q = w.xz/2000.+.5; vec3 a = vec3(.13,.17,.10); bool in_ = q.x > .003 && q.y > .003 && q.x < .997 && q.y < .997; if(in_) a = texture2D(uGround, q).rgb; float river = in_ ? smoothstep(.12, .3, a.b - a.r*1.6 - .02) : 0.;
        vec3 n = vec3(0,1,0), c = a*(ambient(n)*open_(w,n) + uSunC*uSun.y*sunlit(w,n)); float d = distance(w, cameraPosition), road = smoothstep(.115,.095,a.r)*step(a.b,.2);
        c += uEve*vec3(1.,.62,.28)*(.035+.15*road)*(.55+.9*nz(w.xz*.05))*(1.-river);
        if(river > 0.){ vec3 v = normalize(w-cameraPosition); float fade = exp(-d*.0016); vec2 g = (vec2(nz(w.xz*vec2(.10,.2)), nz(w.zx*vec2(.19,.11)+9.))-.5)*.10*fade + (vec2(nz(w.xz*.55), nz(w.zx*.6+4.))-.5)*.10*fade*fade; vec3 r = reflect(v, normalize(vec3(g.x,1.,g.y))); r.y = abs(r.y); float f = .03+.97*pow(1.-clamp(-v.y,0.,1.),4.);
          vec3 wc = mix(mix(vec3(.10,.17,.16), vec3(.018,.028,.05), uEve)*(.6+.6*sunlit(w,n)), sky(r, 1.5)*mix(1.,.9,uEve), clamp(f+.12,0.,1.)); wc += uSunC*(1.-uEve)*pow(max(dot(r,uSun),0.),240.)*1.2; c = mix(c, wc, river); }
        gl_FragColor = vec4(haze(c, w), 1.); ${OUT} }`,
  }));
  const city = new Mesh(g, new ShaderMaterial({
    uniforms: U, vertexShader: 'attribute vec3 tint; attribute vec2 kind; varying vec3 w,n,t; varying vec2 u; varying vec2 k; void main(){ w = position; n = normal; t = tint*tint; u = uv; k = kind; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 w,n,t; varying vec2 u,k; ${COMMON}
      float bandAA(float x, float a, float b){ float f = fwidth(x)*.75+1e-4; return smoothstep(a-f,a+f,x)-smoothstep(b-f,b+f,x); }
      void main(){ vec3 N = normalize(n), v = normalize(w-cameraPosition), a = t, e = vec3(0); float gl = 0.; float kd = floor(k.x+.5);
        if(kd < 2.5){ float gb = kd > .5 && kd < 1.5 ? 1. : 0.; vec2 s = kd > 1.5 ? vec2(1.6,3.6) : gb > .5 ? vec2(1.55,3.9) : vec2(2.5,3.4), g = u/s, i = floor(g), f = fract(g); vec4 q = kd > 1.5 ? vec4(-.1,1.1,.30,.80) : gb > .5 ? vec4(.05,.95,.16,.97) : vec4(.29,.71,.22,.76);
          float px = max(fwidth(g.x), fwidth(g.y)), far = smoothstep(.35,.95,px); float m = bandAA(f.x,q.x,q.y)*bandAA(f.y,q.z,q.w); float area = (min(q.y,1.)-max(q.x,0.))*(q.w-q.z); m = mix(m, area, far); if(u.y < 4.2 && gb < .5){ m = mix(bandAA(fract(u.x/5.),.12,.88)*bandAA(u.y,.7,3.4), .55, far); }
          float h = h12(i*vec2(1.,1.)+k.y*7.31), h2 = h12(floor(g*vec2(.5,1.))+k.y*3.7+5.); float on = mix(step(.64,h2)*(.3+.8*h), .3, far); gl = m;
          vec3 r = reflect(v,N), wc = mix(vec3(.05,.065,.08), a*.35, gb)*(.6+.8*h); float fr = .08+.92*pow(1.-abs(dot(v,N)),4.); r.y = abs(r.y); wc = mix(wc*ambient(N)*2., sky(r, 2.5)*mix(.75,1.,gb), clamp(fr+gb*.42+.1,0.,.95)); e = uEve*m*on*mix(vec3(1.,.55,.22), vec3(1.,.78,.5), h)*(gb > .5 ? .42 : .95)*mix(1.,.6,far); 
          vec3 c = a*(1.-.10*step(f.y,.08)*(1.-far))*(ambient(N)*open_(w,N) + uSunC*max(dot(N,uSun),0.)*sunlit(w,N)); c = mix(c, wc*mix(open_(w,N),1.,.5) + uSunC*max(dot(N,uSun),0.)*sunlit(w,N)*.05, m) + e; gl_FragColor = vec4(haze(c,w),1.); }
        else { vec3 c = a*(ambient(N)*open_(w,N) + uSunC*max(dot(N,uSun),0.)*sunlit(w,N)); if(kd > 3.5) c = mix(c + a*uEve*.42, mix(vec3(dot(c,vec3(.33))), c, .45), uDusk); gl_FragColor = vec4(haze(c,w),1.); }
        ${OUT} }`,
  }));
  city.frustumCulled = ground.frustumCulled = false;
  // hills
  const hp = [], hn = [], hc = [], hi = []; let m = 0;
  for (const [R, H, col] of [[1120, 74, '#6c7f55'], [1500, 150, '#61745a']]) { const n = 160; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, h = H * (0.45 + 0.32 * Math.sin(a * 3 + R) + 0.2 * Math.sin(a * 7.3 + 1) + 0.12 * Math.sin(a * 17)), x = Math.cos(a), z = Math.sin(a), q = new Color(col); for (const [rr, y] of [[R - 170, -4], [R - 60, h * 0.7], [R + 40, h]]) { hp.push(x * rr, y, z * rr); hn.push(-x * 0.55, 0.83, -z * 0.55); hc.push(Math.sqrt(q.r) * 255, Math.sqrt(q.g) * 255, Math.sqrt(q.b) * 255); } if (i < n) for (let j = 0; j < 2; j++) { const o = m + i * 3 + j; hi.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } } m += (n + 1) * 3; }
  const hg = new BufferGeometry(); hg.setAttribute('position', new BufferAttribute(new Float32Array(hp), 3)); hg.setAttribute('normal', new BufferAttribute(new Float32Array(hn), 3)); hg.setAttribute('tint', new BufferAttribute(new Uint8Array(hc), 3, true)); hg.setIndex(hi);
  const hills = new Mesh(hg, new ShaderMaterial({ side: DoubleSide, uniforms: U, vertexShader: 'attribute vec3 tint; varying vec3 w,n,t; void main(){ w = position; n = normal; t = tint*tint; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 w,n,t; ${COMMON} void main(){ vec3 N = normalize(n); float s = .5+.5*sin(w.x*.021+1.7*sin(w.z*.017))*sin(w.z*.026+w.y*.05); vec3 c = t*(.78+.3*s)*(ambient(N)+uSunC*max(dot(N,uSun),0.)*(1.-uEve)); c += uEve*vec3(1.,.6,.3)*step(.962,h12(floor(vec2(atan(w.x,w.z)*760.,w.y*.5))))*.5*step(3.,w.y); gl_FragColor = vec4(haze(c,w),1.); ${OUT} }` }));
  // trees: one soft clump, instanced
  const base = new SphereGeometry(1, 7, 5), tg = new InstancedBufferGeometry(); tg.index = base.index; tg.setAttribute('position', base.attributes.position); const list = small ? trees.filter((_, i) => i % 2) : trees; tg.setAttribute('at', new InstancedBufferAttribute(new Float32Array(list.flatMap(([x, z, s]) => [x, z, s, r()])), 4)); tg.instanceCount = list.length;
  const wood = new Mesh(tg, new ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 at; varying vec3 w,n; varying float s; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); } void main(){ vec3 p = position; float k = .82+.36*h(floor(p*9.)+at.w*50.); n = normalize(p+vec3(0,.25,0)); s = at.w; w = vec3(at.x,0.,at.y) + p*at.z*k*vec3(.8,1.,.8) + vec3(0,at.z*1.25,0); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `varying vec3 w,n; varying float s; ${COMMON} void main(){ vec3 N = normalize(n), a = mix(vec3(.105,.16,.05), vec3(.21,.22,.06), s); vec3 c = a*(ambient(N)*(.55+.45*N.y) + uSunC*max(dot(N,uSun)*.75+.25,0.)*sunlit(w,N)); c += uEve*vec3(.10,.055,.02)*max(0.,-N.y+.2); gl_FragColor = vec4(haze(c,w),1.); ${OUT} }` }));
  wood.frustumCulled = hills.frustumCulled = false;
  return { meshes: [ground, hills, city, wood], tris: I.length / 3 + hi.length / 3 + (list.length * base.index.count) / 3 };
}

// ------------------------------------------------------------------ tower
const K = { stone: 0, fin: 1, glass: 2, rail: 3, dark: 4, wood: 5 };
function kit() {
  const mk = () => ({ P: [], N: [], A: [], Q: [], I: [], n: 0 }), solid = mk(), clear = mk();
  // d: how far the face sits behind the slab edge above it (for its shadow); ao: fixed shading
  const quad = (a, b, c, d, nn, kind, dep, ao, uv) => { const o = kind === 3 ? clear : solid, { P, N, A, Q, I, n } = o; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...nn); A.push(kind, dep, Array.isArray(ao) ? ao[i] : ao); } Q.push(...(uv || [0, 0, 1, 0, 1, 1, 0, 1])); I.push(n, n + 1, n + 2, n, n + 2, n + 3); o.n += 4; };
  const box = (x0, y0, z0, x1, y1, z1, kind, dep = 0, ao = 1, skip = '') => {
    if (!skip.includes('f')) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], kind, dep, ao, [x0, y0, x1, y0, x1, y1, x0, y1]); if (!skip.includes('b')) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], kind, dep, ao, [x1, y0, x0, y0, x0, y1, x1, y1]);
    if (!skip.includes('r')) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], kind, dep, ao, [z1, y0, z0, y0, z0, y1, z1, y1]); if (!skip.includes('l')) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], kind, dep, ao, [z0, y0, z1, y0, z1, y1, z0, y1]);
    if (!skip.includes('t')) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], kind, dep, ao, [x0, z1, x1, z1, x1, z0, x0, z0]); if (!skip.includes('u')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], kind, dep, ao, [x0, z0, x1, z0, x1, z1, x0, z1]);
  };
  const done = (o = solid) => { const { P, N, A, Q, I } = o; const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(N.map((v) => v * 127)), 3, true)); g.setAttribute('kind', new BufferAttribute(new Float32Array(A), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(Q), 2)); g.setIndex(I); return g; };
  return { quad, box, done, clear, count: () => solid.I.length / 3 };
}
function glassBox(k, w, d, h, y0, deps) {
  const x = w / 2, z = d / 2, y1 = y0 + h;
  const run = (from, to, fn, list) => { let a = from; for (const [b0, b1, dep] of list) { if (b0 > a) fn(a, b0, 0.35); fn(Math.max(a, b0), b1, dep); a = b1; } if (a < to) fn(a, to, 0.35); };
  run(-x, x, (a, b, e) => k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], [0, 0, 1], K.glass, e, 1, [a, y0, b, y0, b, y1, a, y1]), deps.f || []); run(-x, x, (a, b, e) => k.quad([b, y0, -z], [a, y0, -z], [a, y1, -z], [b, y1, -z], [0, 0, -1], K.glass, e, 1, [-b, y0, -a, y0, -a, y1, -b, y1]), deps.b || []);
  k.quad([x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z], [1, 0, 0], K.glass, deps.s || 0.35, 1, [-z, y0, z, y0, z, y1, -z, y1]); k.quad([-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z], [-1, 0, 0], K.glass, deps.s || 0.35, 1, [-z, y0, z, y0, z, y1, -z, y1]);
}
function balcony(k, x0, x1, z0, z1, s) {
  const a = Math.min(z0, z1), b = Math.max(z0, z1); k.box(x0, -0.24, a, x1, -0.03, b, K.stone, 0, 1, s > 0 ? 'b' : 'f'); k.quad([x0 + 0.05, -0.245, a], [x1 - 0.05, -0.245, a], [x1 - 0.05, -0.245, b], [x0 + 0.05, -0.245, b], [0, -1, 0], K.wood, 0, 0.8, [x0, a, x1, a, x1, b, x0, b]);
  const zf = s > 0 ? b - 0.05 : a + 0.05; for (const e of [1, -1]) k.quad([e > 0 ? x0 : x1, 0.03, zf], [e > 0 ? x1 : x0, 0.03, zf], [e > 0 ? x1 : x0, 1.03, zf], [e > 0 ? x0 : x1, 1.03, zf], [0, 0, e], K.rail, 0, 1, [x0, 0, x1, 0, x1, 1, x0, 1]);
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const e of [1, -1]) k.quad([x, 0.03, e > 0 ? b : a], [x, 0.03, e > 0 ? a : b], [x, 1.03, e > 0 ? a : b], [x, 1.03, e > 0 ? b : a], [e, 0, 0], K.rail, 0, 1, [a, 0, b, 0, b, 1, a, 1]);
  k.box(x0, 1.03, zf - 0.03, x1, 1.08, zf + 0.03, K.fin, 0, 0.8); for (const x of [x0 + 0.05, x1 - 0.05]) k.box(x - 0.03, 1.03, a, x + 0.03, 1.08, b, K.fin, 0, 0.8);
}
function floorModule(type) {
  const k = kit(), [W, D] = PLATE, x = W / 2, z = D / 2, pent = type === 'pent', pitch = pent ? PENT_PITCH : PITCH, gl = pitch - 0.5;
  if (pent) {
    k.box(-x, -0.4, -z, x, -0.03, z + 1.6, K.stone); k.quad([-x + 0.1, -0.405, -z + 0.1], [x - 0.1, -0.405, -z + 0.1], [x - 0.1, -0.405, z + 1.5], [-x + 0.1, -0.405, z + 1.5], [0, -1, 0], K.wood, 0, 0.75, [-x, -z, x, -z, x, z, -x, z]);
    glassBox(k, 20, 12.4, gl + 0.12, 0, { f: [[-10, 10, 3.4]], b: [[-10, 10, 1.8]], s: 2 });
    for (let i = 0; i <= 12; i++) { const q = -10 + (i * 20) / 12; for (const s of [-1, 1]) k.box(q - 0.05, 0, s * 6.2 - 0.05, q + 0.05, gl + 0.12, s * 6.2 + 0.2 * s, K.fin, s > 0 ? 3.3 : 1.7, 0.8, 'tu'); }
    for (const [a, b] of [[-11.6, 9.2], [11.6, 9.2], [-11.6, -7.6], [11.6, -7.6], [0, 9.2], [0, -7.6]]) k.box(a - 0.14, 0, b - 0.14, a + 0.14, gl + 0.1, b + 0.14, K.fin, 0.3, 1, 'tu');
    const zz = [-z + 0.05, z + 1.55]; for (const q of zz) for (const e of [1, -1]) k.quad([-x * e, 0.03, q], [x * e, 0.03, q], [x * e, 1.03, q], [-x * e, 1.03, q], [0, 0, e], K.rail, 0, 1, [-x, 0, x, 0, x, 1, -x, 1]); for (const q of [-x + 0.05, x - 0.05]) for (const e of [1, -1]) k.quad([q, 0.03, zz[1]], [q, 0.03, zz[0]], [q, 1.03, zz[0]], [q, 1.03, zz[1]], [e, 0, 0], K.rail, 0, 1, [zz[0], 0, zz[1], 0, zz[1], 1, zz[0], 1]);
    for (const q of zz) k.box(-x, 1.03, q - 0.03, x, 1.08, q + 0.03, K.fin, 0, 0.8); for (const q of [-x + 0.05, x - 0.05]) k.box(q - 0.03, 1.03, zz[0], q + 0.03, 1.08, zz[1], K.fin, 0, 0.8);
    for (const [a, b, c, d] of [[-9, 8.9, -5, 9.35], [-3, 8.9, 3, 9.35], [6, 8.9, 10, 9.35], [-11.7, -4, -11.3, 3], [11.3, -4, 11.7, 3]]) { k.box(a, -0.03, b, c, 0.45, d, K.fin, 0, 0.9, 'u'); k.box(a + 0.05, 0.45, b + 0.05, c - 0.05, 0.95, d - 0.05, 6, 0, 0.9, 'u'); }
    return k;
  }
  // slab edge in two steps, so that each storey throws a fine shadow line
  k.box(-x, -0.36, -z, x, -0.02, z, K.stone, 0, 1); k.box(-x + 0.12, -0.5, -z + 0.12, x - 0.12, -0.36, z - 0.12, K.fin, 0.12, 0.55, 't');
  const g = 0.35, one = type === 'one', yb = one ? [5, 11.95] : [4.8, 11.95], dep = one ? 1.7 : 2, fr = [[-yb[1], -yb[0], dep], [yb[0], yb[1], dep]];
  glassBox(k, W - 2 * g, D - 2 * g, gl, 0, { f: fr, b: one ? fr : [] });
  const bays = 16, bz = 10;
  for (let i = 0; i <= bays; i++) { const q = -x + g + (i * (W - 2 * g)) / bays; for (const s of [-1, 1]) { const inB = (s > 0 || one) && Math.abs(q) > yb[0] && Math.abs(q) < yb[1]; k.box(q - (i % 2 ? 0.045 : 0.09), -0.02, Math.min(s * (z - g), s * (z - (i % 2 ? 0.2 : 0.02))), q + (i % 2 ? 0.045 : 0.09), gl, Math.max(s * (z - g), s * (z - (i % 2 ? 0.2 : 0.02))), K.fin, inB ? dep : 0.1, i % 2 ? 0.7 : 1, 'tu' + (s > 0 ? 'b' : 'f')); } }
  for (let i = 1; i < bz; i++) { const q = -z + g + (i * (D - 2 * g)) / bz; for (const s of [-1, 1]) k.box(Math.min(s * (x - g), s * (x - (i % 2 ? 0.2 : 0.02))), -0.02, q - (i % 2 ? 0.045 : 0.09), Math.max(s * (x - g), s * (x - (i % 2 ? 0.2 : 0.02))), gl, q + (i % 2 ? 0.045 : 0.09), K.fin, 0.1, i % 2 ? 0.7 : 1, 'tu' + (s > 0 ? 'l' : 'r')); }
  for (const s of [-1, 1]) { balcony(k, s > 0 ? yb[0] : -yb[1], s > 0 ? yb[1] : -yb[0], z, z + dep, 1); if (one) balcony(k, s > 0 ? yb[0] : -yb[1], s > 0 ? yb[1] : -yb[0], -z, -z - dep, -1); }
  return k;
}
function podium() {
  const k = kit(), [W, D] = PLATE, x = W / 2, z = D / 2; k.box(-x - 9, 0, -z - 5, x + 9, 0.35, z + 6, K.stone, 0, 1, 'u');
  glassBox(k, W - 1.4, D - 1.4, 6.3, 0.35, { f: [[-x, x, 2.2]], b: [[-x, x, 1]], s: 1 }); for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) k.box(-x + 0.3 + i * 2.93 - 0.18, 0.35, s * (z - 0.35) - 0.3, -x + 0.3 + i * 2.93 + 0.18, 6.9, s * (z - 0.35) + 0.3, K.fin, 0.1, 1, 'tu'); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) k.box(s * (x - 0.35) - 0.3, 0.35, -z + i * 3.2 - 0.18, s * (x - 0.35) + 0.3, 6.9, -z + i * 3.2 + 0.18, K.fin, 0.1, 1, 'tu');
  k.box(-x, 6.6, -z, x, 7.4, z, K.stone); k.box(-5, 4.2, z - 0.4, 5, 4.5, z + 4.6, K.fin); k.quad([-5, 4.19, z - 0.4], [5, 4.19, z - 0.4], [5, 4.19, z + 4.6], [-5, 4.19, z + 4.6], [0, -1, 0], K.wood, 0, 1, [-5, 0, 5, 0, 5, 5, -5, 5]);
  glassBox(k, W - 0.8, D - 0.8, 3.3, 7.4, {}); for (let i = 0; i <= 16; i++) for (const s of [-1, 1]) k.box(-x + 0.4 + i * 1.45 - 0.07, 7.4, s * (z - 0.4), -x + 0.4 + i * 1.45 + 0.07, 10.7, s * (z - 0.02), K.fin, 0.1, 1, 'tu'); k.box(-x, 10.65, -z, x, 11.18, z, K.stone);
  glassBox(k, W - 0.8, D - 0.8, 3, 11.2, {}); for (let i = 0; i <= 16; i++) for (const s of [-1, 1]) k.box(-x + 0.4 + i * 1.45 - 0.07, 11.2, s * (z - 0.4), -x + 0.4 + i * 1.45 + 0.07, 14.2, s * (z - 0.02), K.fin, 0.1, 1, 'tu');
  return k;
}
function crown() {
  const k = kit(), [W, D] = PLATE, x = W / 2, z = D / 2; k.box(-x, -0.4, -z, x, 0.05, z + 1.6, K.stone); k.quad([-x + 0.1, -0.405, -z + 0.1], [x - 0.1, -0.405, -z + 0.1], [x - 0.1, -0.405, z + 1.5], [-x + 0.1, -0.405, z + 1.5], [0, -1, 0], K.wood, 0, 0.75, [-x, -z, x, -z, x, z, -x, z]);
  k.box(-7, 0.05, -4.5, 7, 4.2, 4, K.dark, 0, 0.9, 'u'); for (let i = 0; i <= 30; i++) for (const s of [-1, 1]) k.box(-x + 0.4 + (i * (W - 0.8)) / 30 - 0.06, 0.05, s * (z - 0.5) - 0.2, -x + 0.4 + (i * (W - 0.8)) / 30 + 0.06, 5.6, s * (z - 0.5) + 0.2, K.fin, 0, 1, 'u'); for (let i = 1; i < 19; i++) for (const s of [-1, 1]) k.box(s * (x - 0.4) - 0.2, 0.05, -z + 0.5 + (i * (D - 1)) / 19 - 0.06, s * (x - 0.4) + 0.2, 5.6, -z + 0.5 + (i * (D - 1)) / 19 + 0.06, K.fin, 0, 1, 'u');
  k.box(-x + 0.2, 5.3, -z + 0.3, x - 0.2, 5.65, -z + 0.75, K.fin); k.box(-x + 0.2, 5.3, z - 0.75, x - 0.2, 5.65, z - 0.3, K.fin); k.box(-x + 0.2, 5.3, -z + 0.75, -x + 0.65, 5.65, z - 0.75, K.fin); k.box(x - 0.65, 5.3, -z + 0.75, x - 0.2, 5.65, z - 0.75, K.fin);
  return k;
}
export function makeTower() {
  const u = { ...U, uSel: { value: -1 }, uLift: { value: 0 }, uOpen: { value: 0 }, uCut: { value: -1 } };
  const mat = new ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `attribute vec3 kind; attribute vec4 at; varying vec3 w,n; varying vec3 k; varying vec2 u; varying float ly,f,glow,cut,run; varying vec2 cell; uniform float uLift, uOpen, uCut;
      void main(){ vec3 p = position; k = kind; n = normal; u = uv; ly = p.y; f = at.y; glow = at.z; p.y += at.x; p.z += at.w; p.xz *= 1. + at.w*.012; cut = 0.; if(uCut > 0. && at.y > uCut + .5){ p.y += uLift*(16. + (at.y-uCut)*2.2); cut = uLift; } if(uCut > 0. && abs(at.y-uCut) < .5) cut = uOpen; w = p; gl_Position = cut > .995 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `varying vec3 w,n,k; varying vec2 u,cell; varying float ly,f,glow,cut,run; ${COMMON}
      vec3 room(vec2 q, vec3 r, float h, out float lit){ // a furnished box behind the glass
        float cw = 3.9; float id = floor(q.x/cw); vec3 o = vec3(fract(q.x/cw)*cw, q.y, 0.), d = vec3(r.x, r.y, max(r.z,.02)); float a = h12(vec2(id*3.1+17., f*1.7+floor(n.x*2.+n.z*5.)*9.)), b = h11(a*91.7); vec3 t3 = vec3(d.x > 0. ? (cw-o.x)/d.x : -o.x/d.x, d.y > 0. ? (h-o.y)/d.y : -o.y/min(d.y,-1e-4), (4.6-o.z)/d.z); float t = min(t3.x, min(t3.y, t3.z)); vec3 p = o + d*t; float z = p.z/4.6;
        vec3 wall = mix(vec3(.78,.74,.68), mix(vec3(.45,.52,.48), vec3(.66,.44,.34), step(.5,b)), step(.62,a)*.7), c = t == t3.y ? (d.y > 0. ? vec3(.86) : vec3(.42,.29,.18)) : wall*(t == t3.z ? 1. : .86); if(t == t3.z && abs(p.x-cw*.5) < .7 && abs(p.y-1.6) < .42) c = mix(vec3(.75,.42,.22), vec3(.25,.35,.42), b);
        float ts = 2.6/d.z; vec3 s = o + d*ts; if(ts < t && s.y < .78+.08*b && abs(s.x-cw*.5) < 1.15){ c = mix(vec3(.62,.57,.50), vec3(.30,.36,.38), step(.5,b)); z = .56; p = s; }
        lit = step(.34, b); float lamp = 1.5/(1.+1.4*dot(p-vec3(cw*.5,1.9,2.4), p-vec3(cw*.5,1.9,2.4))) + .25; vec3 day = c*mix(1.05,.22,sqrt(z))*mix(1.,.7,p.y/h); vec3 ev = c*lamp*vec3(1.5,.86,.42)*1.9*mix(.06,1.,lit); 
        float cu = o.x < .5+.5*a || o.x > cw-.35 ? 1. : 0.; if(cu > 0. && b < .8){ float fold = .82+.18*sin(o.x*42.); day = mix(day, vec3(.80,.76,.70)*fold, .85); ev = mix(ev, vec3(.95,.62,.36)*fold*mix(.08,.62,lit), .85); }
        return mix(day, ev, uEve); }
      void main(){ if(cut > 0. && h12(floor(gl_FragCoord.xy)) < cut*1.02) discard; vec3 N = normalize(n), V = normalize(w-cameraPosition); float kd = floor(k.x+.5), H = f > 39.5 ? 3.6 : f < 1.5 ? 20. : 3.; vec3 a, c; float nl = max(dot(N,uSun),0.);
        // the slab above throws its edge down the face
        float hs = length(uSun.xz), top = (f < 1.5 ? (ly < 7. ? 6.6 : ly < 11. ? 10.65 : 14.2) : H); float drop = k.y*uSun.y/max(abs(dot(N.xz,uSun.xz)),.12); float sh = (N.y > .5 ? 1. : smoothstep(-.05,.05, (top-ly)-drop)); if(kd < .5 || kd == 6.) sh = 1.; nl *= sh*(1.-uEve);
        float under = kd > .5 && abs(N.y) < .5 ? mix(1., .62+.38*smoothstep(0.,1.6,top-ly), clamp(k.y*1.4,0.,1.)) : 1.;
        if(kd == 2.){ vec3 T = vec3(N.z,0.,-N.x), rr = vec3(dot(V,T), V.y, -dot(V,N)); float yy = f < 1.5 ? (ly < 7. ? ly-.35 : ly < 11. ? ly-7.4 : ly-11.2) : ly, hh = f < 1.5 ? (ly < 7. ? 6.3 : 3.2) : H; float lit; vec2 q = vec2(u.x, yy); vec3 in_ = room(q, rr, hh, lit); float fr = .045+.955*pow(1.-abs(dot(V,N)),5.); vec3 r = reflect(V,N); float wob = (h12(floor(vec2(u.x/1.45,f)))-.5)*.05; r.y += wob; 
          c = in_*(1.-fr)*mix(.95,1.,uEve) + sky(normalize(vec3(r.x,abs(r.y)+.02,r.z)), 1.)*(fr*1.0+.13)*under; c += uSunC*nl*.05; float m = abs(fract(u.x/1.45)-.5)*1.45; c = mix(c, vec3(.05,.045,.04), (1.-smoothstep(.02,.03+fwidth(u.x),.725-m))*.9); c = mix(c, vec3(.05,.045,.04), (1.-smoothstep(.05,.07,yy))*.8); c += glow*vec3(1.35,.72,.26)*(.55+.5*in_)*(1.-.6*uEve); }
        else if(kd == 3.){ float fr = .05+.95*pow(1.-abs(dot(V,N)),4.); float al = .10+fr*.75; c = sky(reflect(V,N), 2.)*.95+uSunC*nl*.03; gl_FragColor = vec4(haze(c,w), al*(1.-cut)); ${OUT} return; }
        else { a = kd < .5 ? vec3(.70,.655,.585) : kd == 1. ? mix(vec3(.17,.335,.28), vec3(.25,.43,.37), h12(floor(vec2(u.x*3.,f*3.+floor(ly*2.)))))*(.9+.2*h12(vec2(floor(w.x*2.)+floor(w.z*2.),f))) : kd == 5. ? vec3(.46,.29,.16)*(.8+.35*h11(floor(u.x*6.))) : kd == 6. ? vec3(.12,.19,.06)*(.6+.9*h12(floor(w.xz*7.)+floor(w.y*9.))) : vec3(.10,.12,.13);
          c = a*(ambient(N)*k.z*under + uSunC*nl); if(kd == 1. || kd == 0.) c += (kd == 1. ? .22 : .05)*a*sky(reflect(V,N), 4.)*under;
          c += uEve*a*vec3(1.,.55,.24)*(kd == 5. ? 1.6 : kd == 1. ? .34*smoothstep(3.4,.0,ly) : N.y < -.5 ? .6 : .05); c += glow*vec3(1.2,.66,.25)*(kd == 5. ? .7 : .28); }
        gl_FragColor = vec4(haze(c,w), 1.); ${OUT} }`,
  });
  const rail = new ShaderMaterial({ uniforms: u, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader, transparent: true, depthWrite: false });
  const mats = mat, group = [], rows = []; let tris = 0;
  const add = (k, floors) => { const g = k.done(), gc = k.clear.n ? k.done(k.clear) : null, a = new InstancedBufferAttribute(new Float32Array(floors.length * 4), 4); floors.forEach(([y, f], i) => { a.setXYZW(i, y, f, 0, 0); rows[f] = { a, i }; }); a.setUsage(35048); g.setAttribute('at', a); g.instanceCount = floors.length; const m = new Mesh(g, mats); m.frustumCulled = false; group.push(m); if (gc) { gc.setAttribute('at', a); gc.instanceCount = floors.length; const r = new Mesh(gc, rail); r.frustumCulled = false; r.renderOrder = 3; group.push(r); } tris += k.count() * floors.length; return m; };
  const range = (a, b) => Array.from({ length: b - a }, (_, i) => [baseY(a + i), a + i]);
  add(podium(), [[0, 1]]); add(floorModule('one'), range(LOW, MID)); add(floorModule('three'), range(MID, TOP)); add(floorModule('pent'), range(TOP, LAST + 1)); add(crown(), [[ROOF, LAST + 1]]);
  const slide = new Float32Array(LAST + 2), aim = new Float32Array(LAST + 2);
  return {
    meshes: group, uniforms: u, tris, hot: -1,
    setHot(n) { if (this.hot > 0) aim[this.hot] = 0; this.hot = n; if (n > 0) aim[n] = 1; },
    step(dt) { let moving = false; for (let i = LOW; i <= LAST; i++) { const d = aim[i] - slide[i]; if (Math.abs(d) < 0.002) { if (d) { slide[i] = aim[i]; write(i); } continue; } slide[i] += d * Math.min(1, dt * 13); write(i); moving = true; } return moving; },
  };
  function write(i) { const r = rows[i]; r.a.setZ(r.i, slide[i]); r.a.setW(r.i, slide[i] * 1.7); r.a.needsUpdate = true; }
}
