// Machined solids as exact geometry: everything is a profile turned about z, or an outline extruded along z,
// and every edge gets a real rounded break with its own normals.
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';

const TAU = Math.PI * 2;

class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  vert(x, y, z, nx, ny, nz, ao) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(ao); return this.c.length - 1; }
  // Wind each triangle to agree with its normals, so callers never think about order.
  tri(a, b, c) {
    const { p, n } = this, A = a * 3, B = b * 3, C = c * 3;
    const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-12) return;
    const d = x * (n[A] + n[B] + n[C]) + y * (n[A + 1] + n[B + 1] + n[C + 1]) + z * (n[A + 2] + n[B + 2] + n[C + 2]);
    d >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(b, d, c); }
  build() {
    const g = new BufferGeometry(), col = new Float32Array(this.c.length * 3);
    this.c.forEach((v, i) => col.fill(v, i * 3, i * 3 + 3));
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setIndex(this.i);
    return g;
  }
}

/** Occlusion inside a bore of radius r that is open at z = a and/or z = b. */
export const bore = (a, b, r, floor = 0.3) => (z) => floor + (1 - floor) * Math.max(a == null ? 0 : Math.exp(-Math.abs(z - a) / (r * 0.95)), b == null ? 0 : Math.exp(-Math.abs(z - b) / (r * 0.95)));

/** Profile: [z, r, break?, ao?]. Going +z is an outside surface, going -z a bore; outward r at the front is a front face. */
export function lathe(profile, { seg = 104, closed = false, ao, into } = {}) {
  const B = into || new Builder(), P = profile, n = P.length, rows = [];
  const dir = (a, b) => { const z = b[0] - a[0], r = b[1] - a[1], l = Math.hypot(z, r) || 1; return [z / l, r / l]; };
  const count = closed ? n : n - 1, out = [];
  for (let k = 0; k < count; k++) {
    const a = P[k], b = P[(k + 1) % n], d = dir(a, b);
    const ca = (closed || k > 0) && a[2] || 0, cb = (closed || k < n - 2) && b[2] || 0;
    out.push({ d, n: [-d[1], d[0]], s: [a[0] + d[0] * ca, a[1] + d[1] * ca, a[3]], e: [b[0] - d[0] * cb, b[1] - d[1] * cb, b[3]] });
  }
  for (let k = 0; k < count; k++) {
    const s = out[k]; rows.push([[...s.s, ...s.n], [...s.e, ...s.n]]);
    const q = out[(k + 1) % count], c = P[(k + 1) % n];
    if (!c[2] || (!closed && k == count - 1)) continue;
    const arc = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, w = (1 - t) ** 2, u = 2 * t * (1 - t), v = t * t, nz = s.n[0] * (1 - t) + q.n[0] * t, nr = s.n[1] * (1 - t) + q.n[1] * t, l = Math.hypot(nz, nr) || 1;
      arc.push([s.e[0] * w + c[0] * u + q.s[0] * v, s.e[1] * w + c[1] * u + q.s[1] * v, c[3], nz / l, nr / l]);
    }
    for (let i = 0; i < 4; i++) rows.push([arc[i], arc[i + 1]]);
  }
  for (const row of rows) {
    const ids = row.map(([z, r, a, nz, nr]) => {
      const o = a ?? (ao ? ao(z, r, nz, nr) : 1), first = B.c.length;
      for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, c = Math.cos(t), s = Math.sin(t); B.vert(r * c, r * s, z, nr * c, nr * s, nz, o); }
      return first;
    });
    for (let i = 0; i < seg; i++) B.quad(ids[0] + i, ids[0] + i + 1, ids[1] + i, ids[1] + i + 1);
  }
  return into ? B : B.build();
}

/** Outline(s) extruded from z0 to z1. loops[0] runs counter-clockwise, holes clockwise. */
export function prism(loops, z0, z1, { b0 = 1, b1 = 1, front = true, back = true, ao, holeAo, crease = 0.8, twist = 0, steps = 1, into } = {}) {
  const B = into || new Builder(), rings = [];
  loops.forEach((L, k) => {
    const n = L.length, e = L.map((p, i) => { const q = L[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const v = L.map((p, i) => {
      const a = e[(i + n - 1) % n], b = e[i], d = a[0] * b[0] + a[1] * b[1], m = 1 / Math.max(0.35, 1 + d), miter = [(a[0] + b[0]) * m, (a[1] + b[1]) * m];
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, avg = [(a[0] + b[0]) / l, (a[1] + b[1]) / l], smooth = d > crease;
      return { p, miter, na: smooth ? avg : a, nb: smooth ? avg : b };
    });
    const rows = [];
    const arc = (z, s, b) => { for (let i = 0; i <= 3; i++) { const t = i / 3 * Math.PI / 2; rows.push({ z: z + s * b * (1 - Math.cos(t)), inset: b * (1 - Math.sin(t)), nxy: Math.sin(t), nz: -s * Math.cos(t) }); } };
    if (b0) arc(z0, 1, b0); else rows.push({ z: z0, inset: 0, nxy: 1, nz: 0 });
    const top = [...rows]; rows.length = 0;
    if (b1) { arc(z1, -1, b1); rows.reverse(); } else rows.push({ z: z1, inset: 0, nxy: 1, nz: 0 });
    const mid = []; for (let i = 1; i < steps; i++) mid.push({ z: z0 + b0 + (z1 - b1 - z0 - b0) * i / steps, inset: 0, nxy: 1, nz: 0 });
    const all = [...top, ...mid, ...rows];
    const put = (q, nn, r) => {
      let x = q.p[0] - q.miter[0] * r.inset, y = q.p[1] - q.miter[1] * r.inset, nx = nn[0] * r.nxy, ny = nn[1] * r.nxy;
      const o = k ? (holeAo ? holeAo(r.z, x, y) : 1) : ao ? ao(x, y, r.z) : 1;
      if (twist) { const t = (r.z - z0) * twist, c = Math.cos(t), s = Math.sin(t); [x, y] = [x * c - y * s, x * s + y * c]; [nx, ny] = [nx * c - ny * s, nx * s + ny * c]; }
      return B.vert(x, y, r.z, nx, ny, r.nz, o);
    };
    for (let i = 0; i < n; i++) {
      const a = v[i], b = v[(i + 1) % n]; let pa, pb;
      all.forEach((r, j) => { const ia = put(a, a.nb, r), ib = put(b, b.na, r); if (j) B.quad(pa, pb, ia, ib); pa = ia; pb = ib; });
    }
    rings.push(v);
  });
  for (const [on, z, b, s] of [[front, z0, b0, -1], [back, z1, b1, 1]]) {
    if (!on) continue;
    const pts = rings.map((v) => v.map((q) => new Vector2(q.p[0] - q.miter[0] * b, q.p[1] - q.miter[1] * b)));
    const t = s > 0 ? twist * (z1 - z0) : 0, c = Math.cos(t), q = Math.sin(t), base = B.c.length;
    for (const p of pts.flat()) B.vert(p.x * c - p.y * q, p.x * q + p.y * c, z, 0, 0, s, ao ? 0.35 + 0.65 * ao(p.x, p.y, z) : 1);
    for (const f of ShapeUtils.triangulateShape(pts[0], pts.slice(1))) B.tri(base + f[0], base + f[1], base + f[2]);
  }
  return into ? B : B.build();
}

export const circle = (r, x = 0, y = 0, n = 48) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU)]);
export const hole = (r, x = 0, y = 0, n = 40) => circle(r, x, y, n).reverse();
export const ngon = (n, flat, ph = 0) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * TAU + ph, r = flat / Math.cos(Math.PI / n); return [r * Math.cos(t), r * Math.sin(t)]; });
export function square(h, r, n = 10) {
  const o = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2, cx = [1, -1, -1, 1][q] * (h - r), cy = [1, 1, -1, -1][q] * (h - r); o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return o;
}
export const around = (n, r, ph = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU + ph), r * Math.sin(i / n * TAU + ph)]);

/** True 20 degree involute outline with a tooth centred on angle ph. internal: the matching space for a ring gear. */
export function involute(N, m, ph = 0, internal = false, backlash = 0.012) {
  const a0 = 20 * Math.PI / 180, inv = (a) => Math.tan(a) - a, rp = N * m / 2, rb = rp * Math.cos(a0);
  const ra = rp + (internal ? 1.2 : 0.96) * m, rf = rp - (internal ? 0.94 : 1.22) * m, half = Math.PI / 2 / N + (internal ? 1 : -1) * backlash * m / rp * 2;
  const psi = (r) => half + inv(a0) - inv(Math.acos(Math.min(1, rb / r))), r0 = Math.max(rb, rf), pitch = TAU / N, o = [], K = 5;
  const at = (r, t) => o.push([r * Math.cos(t), r * Math.sin(t)]);
  for (let i = 0; i < N; i++) {
    const c = ph + i * pitch, side = [];
    if (!internal) { const e = psi(r0), g = pitch / 2 - e; side.push([rf, e + g * 0.62], [rf + 0.06 * m, e + g * 0.34], [rf + 0.24 * m, e + g * 0.12]); }
    for (let k = 0; k <= K; k++) { const r = r0 + (ra - r0) * k / K; if (k || r0 - rf > -1) side.push([r, psi(r)]); }
    const l = side[side.length - 1]; side.push([ra + 0.02 * m, l[1] * 0.72]);
    for (const [r, t] of side) at(r, c - t);
    for (const [r, t] of side.reverse()) at(r, c + t);
  }
  return o;
}

/** External thread with a rounded crest, run out at both ends. */
export function thread(r, pitch, z0, z1, { depth = pitch * 0.58, seg = 40, per = 7 } = {}) {
  const B = new Builder(), rows = Math.ceil((z1 - z0) / pitch * per), tr = (x) => { const p = Math.abs(((x % 1) + 1) % 1 - 0.5) * 2; return Math.min(1, Math.max(0, (p - 0.1) / 0.78)); };
  const rad = (z, t) => { const lead = Math.min(1, Math.max(0, (z1 - z) / (pitch * 1.4))), tail = Math.min(1, Math.max(0, (z - z0) / (pitch * 1.5))), f = tr(z / pitch - t / TAU); return r - depth + depth * f * lead + depth * (1 - f) * (1 - tail) - depth * 0.35 * (1 - lead); };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const z = z0 + (z1 - z0) * j / rows, t = i / seg * TAU, q = rad(z, t), dz = (rad(z + 0.05, t) - rad(z - 0.05, t)) / 0.1, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(1, dz);
    B.vert(q * c, q * s, z, c / l, s / l, -dz / l, 0.35 + 0.65 * Math.max(0, (q - r + depth) / depth));
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; B.quad(a, a + 1, a + seg + 1, a + seg + 2); }
  const re = r - depth * 1.35; lathe([[z1, re], [z1, 0]], { seg, into: B });
  return B.build();
}

/** Half of a pressed ball cage: a flat ring that bows out around each ball. s = -1 or 1. */
export function cage(R, balls, rb, width, s) {
  const B = new Builder(), seg = balls * 26, th = 1.1, f = (t) => { const d = (((t / TAU * balls) % 1 + 1.5) % 1 - 0.5) / balls * TAU * R; return Math.max(0.05, rb + 0.7 - d * d / (2.1 * rb) * 1.15 - 0.6); };
  const sec = [[-width / 2, 0], [width / 2, 0], [width / 2, th], [-width / 2, th]], nn = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let k = 0; k < 4; k++) {
    const a = sec[k], b = sec[(k + 1) % 4], base = B.c.length;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * TAU, z = f(t), slope = (f(t + 0.002) - f(t - 0.002)) / 0.004 / R, l = Math.hypot(1, slope), c = Math.cos(t), sn = Math.sin(t);
      for (const q of [a, b]) { const r = R + q[0], [nr, nz] = nn[k]; B.vert(r * c, r * sn, s * (z + q[1]), nr * c + nz * slope / l * sn, nr * sn - nz * slope / l * c, s * nz / l, 0.85); }
    }
    for (let i = 0; i < seg; i++) B.quad(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 3);
  }
  return B.build();
}

export function merge(list) {
  const P = [], N = [], C = [], I = []; let o = 0;
  for (const g of list) { const a = g.attributes; for (const [d, k] of [[P, 'position'], [N, 'normal'], [C, 'color']]) { const s = a[k].array; for (let i = 0; i < s.length; i++) d.push(s[i]); } const x = g.index.array; for (let i = 0; i < x.length; i++) I.push(x[i] + o); o += a.position.count; }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); g.setIndex(I);
  return g;
}
export const moved = (g, x, y, z = 0) => g.clone().translate(x, y, z);
