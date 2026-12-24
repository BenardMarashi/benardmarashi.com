// One physical book: boards with rounded edges, a rounded back with hinge grooves, a block of leaves, headbands.
// Local frame, in centimetres: spine at -x, front cover facing +z, standing on y = 0.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, RGBAFormat, SRGBColorSpace, BoxGeometry, Vector4 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { wear } from './photo.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const geo = (pos, uv, idx) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); if (uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };

/** Four height fields in one tile, 2 cm square: linen weave, leather grain, laid paper, brushed paint. */
function tile() {
  const N = 256, d = new Uint8Array(N * N * 4); let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, noise = (n) => { const a = Array.from({ length: n * n }, rnd); return (x, y) => { x = x * n; y = y * n; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), q = (p, r) => a[((r % n) + n) % n * n + ((p % n) + n) % n]; return (q(i, j) * (1 - s(u)) + q(i + 1, j) * s(u)) * (1 - s(v)) + (q(i, j + 1) * (1 - s(u)) + q(i + 1, j + 1) * s(u)) * s(v); }; };
  const a = noise(8), b = noise(32), c = noise(96), T = 30, warp = Array.from({ length: T }, () => 0.75 + rnd() * 0.5), weft = Array.from({ length: T }, () => 0.75 + rnd() * 0.5);
  const cells = Array.from({ length: 420 }, () => [rnd(), rnd()]), grid = {}; cells.forEach((p) => (grid[`${Math.floor(p[0] * 16)},${Math.floor(p[1] * 16)}`] ??= []).push(p));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, U = u * T + (b(u, v) - 0.5) * 0.25, V = v * T + (b(v, u) - 0.5) * 0.25, i = Math.floor(U), j = Math.floor(V), fu = U - i - 0.5, fv = V - j - 0.5, over = (i + j) & 1, ii = ((i % T) + T) % T, jj = ((j % T) + T) % T;
    const w1 = Math.cos(fu * PI) ** 0.7 * (over ? Math.cos(fv * PI * 0.8) : 0.45) * warp[ii], w2 = Math.cos(fv * PI) ** 0.7 * (over ? 0.45 : Math.cos(fu * PI * 0.8)) * weft[jj], o = (y * N + x) * 4;
    let d1 = 9, d2 = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const gx = Math.floor(u * 16) + p, gy = Math.floor(v * 16) + q; for (const [cx, cy] of grid[`${(gx + 16) % 16},${(gy + 16) % 16}`] || []) { const dx = cx + Math.floor(gx / 16) - u, dy = cy + Math.floor(gy / 16) - v, l = Math.hypot(dx, dy); if (l < d1) { d2 = d1; d1 = l; } else if (l < d2) d2 = l; } }
    d[o] = 235 * clamp(Math.max(w1, w2) * 0.85 + c(u, v) * 0.12); d[o + 1] = 255 * clamp(Math.min(1, (d2 - d1) * 26) * 0.7 + b(u, v) * 0.3); d[o + 2] = 255 * clamp(c(u, v) * 0.5 + b(u, v) * 0.3 + (Math.sin(u * PI * 2 * 16) * 0.5 + 0.5) * 0.12); d[o + 3] = 255 * clamp(c(u, v * 0.06 + 0.2) * 0.6 + a(u, v) * 0.4);
  }
  const t = new DataTexture(d, N, N, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Page edges: hundreds of leaves, none quite level. 1 unit of v = 3 cm of thickness. */
function leaves() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); let sd = 3; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 1.6 + rnd() * 1.4) { const k = rnd(); g.fillStyle = `rgba(70,48,24,${0.1 + k * k * 0.5})`; g.fillRect(0, y, 256, 0.7 + rnd() * 0.6); if (rnd() > 0.7) { g.fillStyle = `rgba(60,40,20,${rnd() * 0.3})`; g.fillRect(rnd() * 200, y, 40 + rnd() * 100, 1.2); } }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
let TILE, LEAF; export const tiles = () => (TILE ??= tile()); export const leafMap = () => (LEAF ??= leaves());

/** Paint, cloth, paper or leather with a height field, stamped foil and age, all from one mask. */
const KIND = { cloth: [new Vector4(1, 0, 0, 0), 0.034, 0.9], jacket: [new Vector4(0, 0, 1, 0), 0.0035, 0.42], paper: [new Vector4(0, 0, 1, 0), 0.006, 0.55], leather: [new Vector4(0, 0, 1, 0), 0.004, 0.5], paint: [new Vector4(0, 0, 0, 1), 0.007, 0.5] };
export function surface(kind, { map, mask, color = '#fff', size = [1, 1], ...rest } = {}) {
  const [sel, bump, rough] = KIND[kind], m = new MeshStandardMaterial({ ...(map && { map }), color, roughness: rough, ...rest }), u = m.userData.u = { uTile: { value: tiles() }, uMask: { value: mask || null }, uSel: { value: sel }, uBump: { value: bump }, uSize: { value: size }, uShelf: { value: 0 } };
  m.customProgramCacheKey = () => 'surf' + (mask ? 1 : 0) + (map ? 1 : 0);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCm; varying vec3 vLoc; uniform vec2 uSize;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvCm = uv * uSize; vLoc = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vCm; varying vec3 vLoc; uniform sampler2D uTile, uMask; uniform vec4 uSel; uniform float uBump, uShelf;
      ${mask ? 'vec3 maskAt(vec2 p){ return texture2D(uMask, p).rgb; }' : 'vec3 maskAt(vec2 p){ return vec3(0., .5, 0.); }'}
      float reliefAt(vec2 p, vec2 c, float near){ vec3 k = maskAt(p); vec4 t = texture2D(uTile, c * .5), t2 = texture2D(uTile, c * .21 + .3); float a = dot(t, uSel) * uBump, b = (t.g * .5 + t2.g * .5) * .03; return k.g * .05 + mix(a, b, k.b) * (1. - .72 * k.r) * near; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${map ? 'vec2 mUv = vMapUv;' : 'vec2 mUv = vCm;'} vec3 mk = maskAt(mUv); vec4 tl = texture2D(uTile, vCm * .5); float grain = mix(dot(tl, uSel), tl.g, mk.b); diffuseColor.rgb *= 1. - (1. - grain) * mix(uBump * 9., .22, mk.b) * (1. - mk.r);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .46, mk.b), .24, mk.r); ')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1., mk.r);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float px = length(fwidth(vCm)), near = 1. - smoothstep(.03, .12, px); vec2 dx = dFdx(mUv), dy = dFdy(mUv), cx = dFdx(vCm), cy = dFdy(vCm); float h0 = reliefAt(mUv, vCm, near); vec2 dH = vec2(reliefAt(mUv + dx, vCm + cx, near) - h0, reliefAt(mUv + dy, vCm + cy, near) - h0);
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
      .replace('#include <opaque_fragment>', `{ float ao = mix(1., mix(.5, 1., smoothstep(-.2, 2.6, vLoc.y)), uShelf); outgoingLight *= ao; }\n#include <opaque_fragment>`);
  };
  return m;
}

const J = 0.75; // width of the hinge
export class Book {
  constructor(b, i, atlas, maps) {
    Object.assign(this, b); this.i = i; this.group = new Group(); const { w: W, h: H, t: T } = b, soft = b.bind == 'paper', bt = this.bt = soft ? 0.07 : 0.28, sq = this.sq = soft ? 0.0 : 0.32, UW = T + W;
    const [x, y, pw, ph] = atlas.at[b.id], [AW, AH] = atlas.size, win = (t) => { const c = t.clone(); c.repeat.set(pw / AW, ph / AH); c.offset.set(x / AW, 1 - (y + ph) / AH); c.updateMatrix(); return c; };
    this.low = { map: win(maps[0]), mask: maps[1] };
    this.mat = surface(b.bind, { map: this.low.map, mask: this.low.mask, size: [UW, H], side: DoubleSide });
    this.plain = b.bind == 'leather' ? this.mat : surface(b.bind, { color: b.ground, size: [UW, H] }); this.edgeMat = b.edge == 'gilt' ? new MeshStandardMaterial({ color: '#d8ab4e', metalness: 0.85, roughness: 0.38, map: leafMap() }) : new MeshStandardMaterial({ color: b.edge, roughness: 0.92, map: leafMap() });
    const project = (g, back) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let k = 0; k < p.count; k++) { uv[k * 2] = (T + clamp(p.getX(k) + W / 2, 0, W)) / UW; uv[k * 2 + 1] = clamp(p.getY(k) / H); } g.setAttribute('uv', new BufferAttribute(uv, 2)); return g; };
    const board = (z) => { const g = new RoundedBoxGeometry(W - J, H, bt, 2, Math.min(0.09, bt / 2.2)); g.translate(J / 2, H / 2, z); return project(g); };
    // hinge pivot for the front board
    this.hx = -W / 2 + 0.3; this.hz = T / 2 - 0.05; this.front = new Group(); this.front.position.set(this.hx, 0, this.hz);
    const fg = board(T / 2 - bt / 2); fg.translate(-this.hx, 0, -this.hz); this.cover = new Mesh(fg, this.mat); this.front.add(this.cover);
    this.back = new Mesh(board(-T / 2 + bt / 2), this.plain);
    this.spine = new Mesh(this.spineGeo(), this.mat); this.sp0 = this.spine.geometry.attributes.position.array.slice(); this.block = new Mesh(this.blockGeo(0), this.edgeMat); this.group.add(this.front, this.back, this.spine, this.block);
    if (!soft) { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'); g.fillStyle = b.end[0]; g.fillRect(0, 0, 64, 4); g.fillStyle = b.end[1]; for (let k = 0; k < 64; k += 8) g.fillRect(k, 0, 4, 4); const t = new CanvasTexture(c); t.wrapS = RepeatWrapping; t.repeat.x = T / 1.1; t.colorSpace = SRGBColorSpace; const hm = new MeshStandardMaterial({ map: t, roughness: 0.6 });
      for (const y0 of [sq - 0.02, H - sq + 0.02]) { const n = 6, P = [], V = [], I = []; for (let a = 0; a <= n; a++) for (let q = 0; q < 2; q++) { const an = a / n * PI * 2; P.push(-W / 2 + 0.3 + Math.cos(an) * 0.13, y0 + Math.sin(an) * 0.13, (q ? 1 : -1) * (T / 2 - bt)); V.push(q, a / n); } for (let a = 0; a < n; a++) { const o = a * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } const h = new Mesh(geo(P, V, I), hm); this.group.add(h); } }
    this.hit = new Mesh(new BoxGeometry(W + 0.4, H, T)); this.hit.position.y = H / 2; this.hit.visible = false; this.hit.userData.book = this; this.group.add(this.hit);
    this.group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.hit.castShadow = false;
    // where every point sits in the closed book, for the photographs
    const at = (m, x = 0, z = 0) => { const h = m.geometry.attributes.position.clone(); for (let k = 0; k < h.count; k++) h.setXYZ(k, h.getX(k) + x, h.getY(k), h.getZ(k) + z); m.geometry.setAttribute('home', h); }; at(this.cover, this.hx, this.hz); for (const m of this.group.children) if (m.isMesh && m != this.hit) at(m);
    this.mats = [...new Set([this.mat, this.plain, this.edgeMat, ...this.group.children.filter((m) => m.isMesh && m != this.hit).map((m) => m.material)])]; for (const m of this.mats) wear(m);
  }
  spineGeo() {
    const { w: W, h: H, t: T, bind } = this, UW = T + W, soft = bind == 'paper', bulge = soft ? 0.02 : Math.min(0.55, T * 0.15), dip = soft ? 0.03 : 0.17, prof = [], x0 = -W / 2 + J + 0.06, th = soft ? 0.05 : 0.14;
    const push = (x, z, u) => prof.push([x, z, u]); for (const [k, d] of [[0, 0.03], [0.3, dip * 0.7], [0.55, dip], [0.8, dip * 0.6]]) push(x0 - k * J, T / 2 - d, (T + J - k * J) / UW);
    const n = soft ? 4 : 14, R = T / 2 - 0.02; for (let i = 0; i <= n; i++) { const a = i / n * 2 - 1, z = -a * R, q = Math.sqrt(1 - Math.min(1, a * a) * 0.98); push(-W / 2 + 0.1 - (soft ? 0.12 * Math.min(1, q * 4) : q * (0.12 + bulge)), z * (soft ? 1 : 0.995), (z + T / 2) / T * T / UW); }
    for (const [k, d] of [[0.8, dip * 0.6], [0.55, dip], [0.3, dip * 0.7], [0, 0.03]]) push(x0 - k * J, -T / 2 + d, 0.001);
    const bands = bind == 'leather' ? [3.7, 7.1, 10.5, 13.9, 17.6].map((y) => H - y) : [], ys = [0, 0.05, 0.5]; for (const b of [...bands].sort((a, b) => a - b)) for (const d of [-0.32, -0.2, -0.12, 0, 0.12, 0.2, 0.32]) ys.push(b + d); ys.push(H / 2 + 0.001, H - 0.5, H - 0.05, H); ys.sort((a, b) => a - b);
    const m = prof.length, P = [], V = [], I = []; const nrm = prof.map(([x, z], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
    for (const side of [0, 1]) for (const y of ys) prof.forEach(([x, z, u], i) => { const c = clamp((y < H / 2 ? y : H - y) / 0.05) * 0.5 + 0.5, bd = bands.reduce((s, b) => s + Math.exp(-(((y - b) / 0.17) ** 4)), 0) * 0.17 * (Math.abs(z) < T / 2 - 0.06 ? 1 : 0.2), o = side ? -th : bd - (1 - c) * 0.04; P.push(x + nrm[i][0] * o, y, z + nrm[i][1] * o); V.push(u, y / H); });
    const k = ys.length * m; for (let r = 0; r < ys.length - 1; r++) for (let i = 0; i < m - 1; i++) { const a = r * m + i, b = a + 1, c = a + m, d = c + 1; I.push(a, c, b, b, c, d, k + a, k + b, k + c, k + b, k + d, k + c); }
    for (const r of [0, ys.length - 1]) for (let i = 0; i < m - 1; i++) { const a = r * m + i, b = a + 1; r ? I.push(a, k + a, b, b, k + a, k + b) : I.push(a, b, k + a, b, k + b, k + a); } return geo(P, V, I);
  }
  /** The block of leaves. open = 0 closed and square, 1 lying open with the page swell toward the gutter. */
  blockGeo(open) {
    const { w: W, h: H, t: T, bt, sq } = this, x0 = -W / 2 + 0.3, x1 = W / 2 - sq, y0 = sq, y1 = H - sq, z0 = -T / 2 + bt, z1 = T / 2 - bt, N = 24, M = 6, P = [], V = [], I = []; const top = swell(x1 - x0, N, open);
    const quad = (a, b, c, d) => I.push(a, b, c, c, b, d), strip = (pts, uvs) => { const o = P.length / 3, n = pts.length / 2; pts.forEach((p, i) => { P.push(...p); V.push(...uvs[i]); }); for (let i = 0; i < n - 1; i++) quad(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 3); };
    const conc = (q) => (1 - (q * 2 - 1) ** 2) * Math.min(0.3, T * 0.08), zt = (i) => z1 + top[i][1] - 0.02, xt = (i) => x0 + top[i][0];
    // leaves at the front, at the back, along the fore-edge, and at head and tail
    let a = [], u = []; for (let i = 0; i <= N; i++) { a.push([xt(i), y1, zt(i)], [xt(i), y0, zt(i)]); u.push([0.5, 0.5], [0.5, 0.5]); } strip(a, u); a = [[x1, y1, z0], [x1, y0, z0], [x0, y1, z0], [x0, y0, z0]]; strip(a, a.map(() => [0.5, 0.5]));
    a = []; u = []; for (let j = 0; j <= M; j++) { const q = j / M, z = zt(N) + (z0 - zt(N)) * q, x = xt(N) - conc(q) + (x1 - xt(N)) * q; a.push([x, y1, z], [x, y0, z]); u.push([0, z / 3], [H / 12, z / 3]); } strip(a, u);
    for (const [y, f] of [[y1, 1], [y0, 0]]) { const o = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const q = j / M, z = zt(i) + (z0 - zt(i)) * q, sx = x0 + (xt(i) - x0) * (1 - q) + (x1 - x0) * i / N * q, x = sx - conc(q) * (i / N) ** 3; P.push(x, y, z); V.push(x / 12, z / 3); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = o + i * (M + 1) + j, r = p + M + 1; f ? I.push(p, r, p + 1, p + 1, r, r + 1) : I.push(p, p + 1, r, p + 1, r + 1, r); } }
    const g = geo(P, V, I); g.setAttribute('home', g.attributes.position); return g;
  }
  /** The cloth over the hinge folds back with the front board. */
  swing(k) {
    this.front.rotation.y = -k * PI; if (this.k === k) return; this.k = k; const g = this.spine.geometry, p = g.attributes.position, o = this.sp0, c = Math.cos(k * PI), s = Math.sin(k * PI), z0 = this.t / 2 - 0.4;
    for (let i = 0; i < p.count; i++) { const x = o[i * 3] - this.hx, z = o[i * 3 + 2] - this.hz; if (o[i * 3 + 2] > z0 && x > 0) p.setXYZ(i, this.hx + x * c - z * s, o[i * 3 + 1], this.hz + x * s + z * c); else p.setXYZ(i, o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); } p.needsUpdate = true; g.computeVertexNormals();
  }
  skin(t) { const s = t || this.low; this.mat.map = s.map; this.mat.userData.u.uMask.value = s.mask; this.hi = t || null; }
  /** 1: wears the photograph, 0: live. */
  set own(v) { if (this.own_ !== v) { this.own_ = v; for (const m of this.mats) m.userData.p.pOwn.value = v; } }
  set shelf(v) { this.mat.userData.u.uShelf.value = v; this.plain.userData.u.uShelf.value = v; }
}

/** Resting curve of a page from the gutter out: lifts, then settles. rise = height it ends at. */
export function rest(s, L, open, rise = 0, A = 0.72) { const l = 1.7, k = A * l * (1 - Math.exp(-L / l)); return (A * Math.exp(-s * L / l) - (k - rise) / L) * open; }
export function swell(L, N, open) { const out = [[0, 0]]; let x = 0, z = 0; for (let i = 0; i < N; i++) { const a = rest((i + 0.5) / N, L, open); x += Math.cos(a) * L / N; z += Math.sin(a) * L / N; out.push([x, z]); } return out; }

const ss0 = (q) => { q = clamp(q); return q * q * (3 - 2 * q); };
/** One leaf, printed on both sides, that bends as it turns. */
export class Leaf {
  constructor(L, y0, y1, front, back, tone) {
    this.L = L; this.N = 30; const n = this.N + 1, V = new Float32Array(n * 4), VB = new Float32Array(n * 4), I = [], B = []; this.p = new Float32Array(n * 6); this.nf = new Float32Array(n * 6); this.nb = new Float32Array(n * 6); this.y = [y0, y1];
    for (let i = 0; i < n; i++) { const u = i / this.N; V.set([u, 0, u, 1], i * 4); VB.set([1 - u, 0, 1 - u, 1], i * 4); if (i) { const a = i * 2 - 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); B.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const P = new BufferAttribute(this.p, 3), mk = (uv, nn, idx, map) => { const g = new BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', new BufferAttribute(nn, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(idx); const m = new Mesh(g, new MeshStandardMaterial({ ...(map && { map }), color: map ? '#eceffc' : tone, roughness: 0.9 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
    this.group = new Group(); this.f = mk(V, this.nf, I, front); this.b = mk(VB, this.nb, B, back); this.group.add(this.f, this.b); this.P = P;
  }
  bend(t, open, x0, z0, rise, lift) {
    let x = x0 - 0.06 * t, z = z0 + rise * 0.82 * ss0(t * 2.2); const { N, L, p, nf, nb, y } = this, ss = (q) => q * q * (3 - 2 * q), put = (i, a) => { const o = i * 6, s = Math.sin(a), c = Math.cos(a); p.set([x, y[0], z, x, y[1], z], o); nf.set([-s, 0, c, -s, 0, c], o); nb.set([s, 0, -c, s, 0, -c], o); };
    const ang = (s) => { const k = ss(clamp(t * 1.6 - 0.6 * s)); return rest(s, L, open, lift) * (1 - k) + (PI - rest(s, L, 1, rise * 0.18, 0.62)) * k; }; put(0, ang(0)); for (let i = 1; i <= N; i++) { const a = ang((i - 0.5) / N); x += Math.cos(a) * L / N; z += Math.sin(a) * L / N; put(i, ang(i / N)); }
    this.P.needsUpdate = this.f.geometry.attributes.normal.needsUpdate = this.b.geometry.attributes.normal.needsUpdate = true;
  }
  dispose() { for (const m of [this.f, this.b]) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
}
