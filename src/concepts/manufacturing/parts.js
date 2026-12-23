// The planetary gearhead, dimensioned so it really goes together. Units are millimetres-ish; z is the shaft, 0 is the front face.
// Sun 18 teeth, planets 18, ring 54, module 3.5: one output turn for every four input turns.
import { Group, InstancedMesh, Matrix4, Mesh, SphereGeometry, TorusGeometry, BufferAttribute } from 'three';
import { around, bore, cage, circle, hole, involute, lathe, merge, moved, ngon, prism, square, thread } from './geo.js';

const Q = Math.PI / 2, M = 3.5, SUN = 18, PLA = 18, RING = 54, ORBIT = (SUN + PLA) * M / 2;
const BOLT = around(4, 114, Math.PI / 4), DOWEL = around(4, 114, 0);
const mesh = (g, m) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const group = (...o) => { const g = new Group(); g.add(...o); return g; };
const white = (g) => { g.setAttribute('color', new BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const teeth = (N) => { const rp = N * M / 2; return (x, y) => { const t = (Math.hypot(x, y) - rp + 1.25 * M) / (2.2 * M); return 0.32 + 0.68 * Math.min(1, Math.max(0, t)); }; };

export function screw(m) {
  const knurl = Array.from({ length: 192 }, (_, i) => { const t = i / 192 * Math.PI * 2, r = 10.6 - 0.34 * [0, 0.5, 1, 0.5][i % 4]; return [r * Math.cos(t), r * Math.sin(t)]; });
  const hex = ngon(6, 5.1).reverse();
  return mesh(merge([
    prism([knurl, hex], -12.5, -2, { b0: 0.9, b1: 0.01, back: false, crease: 0.9, holeAo: bore(-12.5, null, 5.5, 0.18) }),
    prism([ngon(6, 5.1)], -5, -4.9, { b0: 0, b1: 0, back: false, ao: () => 0.3 }),
    lathe([[-2, 10.3], [0, 10.3, 0.6], [0, 6.1, 0.8], [24, 6.1, 0.4], [24.4, 5.4]], { seg: 64 }),
    thread(6.1, 2.5, 24, 80, { seg: 36 }),
  ]), m.red);
}
export function cover(m) {
  const front = BOLT.map(([x, y]) => hole(12, x, y)), thru = BOLT.map(([x, y]) => hole(6.8, x, y)), out = square(118, 21);
  return group(
    mesh(merge([prism([out, hole(56, 0, 0, 96), ...front], 0, 12, { b0: 1.6, b1: 0, back: false, holeAo: bore(0, null, 14, 0.4) }),
      prism([out, hole(56, 0, 0, 96), ...thru], 12, 30, { b0: 0, b1: 1.6, holeAo: bore(12, null, 9, 0.25) })]), m.alu),
    mesh(lathe([[30, 57], [20, 57], [20, 22, 0.6], [-6, 22, 0.8], [-6, 32, 0.8], [-15, 32, 1.4], [-15, 50, 1.8], [3, 50, 1.5], [3, 57]], { ao: (z, r, nz, nr) => nr < -0.5 ? bore(-15, null, r * 1.1, 0.25)(z) : r < 32 && z > -7 && z < 0 ? 0.72 : z > 2 && z < 4 ? 0.62 : 1 }), m.aluTurned),
  );
}
export const oring = (m) => mesh(white(new TorusGeometry(102.4, 2.9, 24, 160)), m.rubber);
export function sun(m) {
  const spline = []; for (let i = 0; i < 12; i++) for (const [r, t] of [[13.6, -0.42], [13.8, -0.27], [16.6, -0.215], [17, -0.17], [17, 0.17], [16.6, 0.215], [13.8, 0.27], [13.6, 0.42]]) { const a = i / 12 * Math.PI * 2 + t * 0.62; spline.push([r * Math.cos(a), r * Math.sin(a)]); }
  return group(
    mesh(merge([
      prism([spline, hole(5, 0, 0, 32)], -122, -56, { b0: 1.7, b1: 0.6, ao: (x, y) => 0.45 + 0.55 * (Math.hypot(x, y) - 13.6) / 3.4 }),
      lathe([[-122, 5, 0], [-117.5, 0.01, 0]].reverse(), { seg: 48, ao: () => 0.4 }),
      lathe([[-56, 10], [-56, 18.6, 1.2], [-50, 18.6, 0.5], [-50, 16.4, 0.5], [-46, 16.4, 0.5], [-46, 18.6, 0.5], [-42, 18.6]], {}),
      lathe([[21.5, 20.6], [21.5, 28, 1.3], [29.5, 28, 1.3], [29.5, 22.5, 1.5], [33, 22.5]], {}),
    ]), m.steel),
    mesh(lathe([[-42, 18.6], [-42, 20.6, 1.2], [21.5, 20.6]], {}), m.ground),
    mesh(prism([involute(SUN, M, Q)], 32, 75, { b0: 0.8, b1: 0.8, ao: teeth(SUN) }), m.steel),
  );
}
export function planet(m, phase) {
  return group(
    mesh(prism([involute(PLA, M, phase + Math.PI / PLA), hole(17.5, 0, 0, 64)], 34, 72, { b0: 0.8, b1: 0.8, ao: teeth(PLA) }), m.gear),
    mesh(lathe([[31.5, 11.6, 0.8], [31.5, 18, 0.8], [74, 18, 0.8], [74, 11.6, 0.8]], { closed: true, seg: 72, ao: (z, r, nz, nr) => nr < -0.5 ? bore(31.5, 74, 12, 0.25)(z) : 1 }), m.brass),
  );
}
const PINS = around(3, ORBIT, Q), WINDOWS = around(3, ORBIT - 2, Q + Math.PI / 3);
const shaftEnd = () => { // output end with a milled keyway
  const r = 28, w = 5, o = [], a = Math.asin(w / r), n = 80; for (let i = 0; i <= n; i++) { const t = Q + a + i / n * (Math.PI * 2 - 2 * a); o.push([r * Math.cos(t), r * Math.sin(t)]); }
  o.push([w, 20], [-w, 20]); return o;
};
/** step 2 turned, 3 milled, 4 finished. */
export function carrierBody(m, step = 4) {
  const holes = step > 2 ? [...PINS.map(([x, y]) => hole(11.4, x, y, 48)), ...WINDOWS.map(([x, y]) => hole(19, x, y, 64))] : [];
  const g = group(mesh(merge([
    prism([circle(88, 0, 0, 160), hole(20, 0, 0, 64), ...holes], 77, 100, { b0: 1.7, b1: 1.7, holeAo: bore(77, 100, 16, 0.4) }),
    lathe([[84, 20], [77.2, 20, 0.8]], { seg: 64, ao: () => 0.6 }), lathe([[84, 0.01], [84, 20]], { seg: 64, ao: (z, r) => 0.5 + r / 60 }),
    lathe([[99, 43], [108, 43, 1.4], [108, 35, 1]], {}),
  ]), m.steel));
  g.add(mesh(lathe([[107, 35], [139, 35, 1.2], [139, 28]], {}), step > 3 ? m.ground : m.steel));
  if (step > 3) g.add(mesh(merge([lathe([[139, 28], [158, 28]], {}), prism([shaftEnd()], 158, 222, { b0: 0, b1: 2.2, ao: (x, y) => (Math.abs(x) < 5.2 && y > 19 && y < 27 ? 0.45 : 1) })]), m.ground));
  else g.add(mesh(lathe([[139, 28], [222, 28, 2.2], [222, 0.01]], {}), m.steel));
  return g;
}
export const pin = (m) => mesh(lathe([[36, 0.01], [36, 11.3, 1.8], [99, 11.3, 1.2], [99, 0.01]], { seg: 72 }), m.ground);
export { PINS, WINDOWS };
export const carrier = (m) => { const g = carrierBody(m, 4); for (const [x, y] of PINS) { const p = pin(m); p.position.set(x, y, 0); g.add(p); } return g; };

export function ring(m) {
  const out = circle(127, 0, 0, 200), bolt = BOLT.map(([x, y]) => hole(6.9, x, y)), dow = DOWEL.map(([x, y]) => hole(4.6, x, y)), rp = RING * M / 2;
  return mesh(prism([out, involute(RING, M, Q + Math.PI / RING, true).reverse(), ...bolt, ...dow], 30, 76, {
    b0: 1.3, b1: 1.3, holeAo: (z, x, y) => { const r = Math.hypot(x, y); return r > 101 ? bore(30, 76, 8, 0.25)(z) : 0.36 + 0.64 * Math.min(1, Math.max(0, (rp + 1.2 * M - r) / (2.1 * M))); },
  }), m.gear);
}
export function bearing(m) {
  const R = 53, n = 10, rb = 10.2, g0 = 109, g1 = 137, c = 123, race = (r0, s, zs) => zs.map((z) => [z, r0 + s * (Math.sqrt(Math.max(0, 11.2 ** 2 - (z - c) ** 2))), 0, 0.62]);
  const zs = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map((v) => v + c);
  const outer = lathe([[g0, 62, 0.8], [g0, 71, 1.6], [g1, 71, 1.6], [g1, 62, 0.8], ...race(R, 1, zs).reverse()].map((p, i) => i > 3 ? [p[0], Math.max(62, p[1]), 0, 0.62] : p), { closed: true });
  const inner = lathe([[g0, 35.2, 1.4], [g0, 44, 0.8], ...race(R, -1, zs).map((p) => [p[0], Math.min(44, p[1]), 0, 0.62]), [g1, 44, 0.8], [g1, 35.2, 1.4]], { closed: true });
  const balls = new InstancedMesh(white(new SphereGeometry(rb, 28, 18)), m.chrome, n), x = new Matrix4(); balls.castShadow = balls.receiveShadow = true;
  around(n, R).forEach(([a, b], i) => balls.setMatrixAt(i, x.makeTranslation(a, b, 0)));
  const cages = group(balls, mesh(merge([cage(R, n, rb, 5, -1), cage(R, n, rb, 5, 1)]), m.brass)); cages.position.z = c; cages.name = 'cage';
  const inn = mesh(inner, m.red); inn.name = 'inner';
  return group(mesh(outer, m.red), inn, cages);
}
export function housing(m) {
  const tap = BOLT.map(([x, y]) => hole(5.6, x, y)), dow = DOWEL.map(([x, y]) => hole(4.4, x, y));
  const mount = around(4, 80, Math.PI / 4);
  return group(
    mesh(prism([square(118, 21), hole(97, 0, 0, 160), ...tap, ...dow], 76, 101, { b0: 1.6, b1: 1.6, holeAo: (z, x, y) => (Math.hypot(x, y) > 99 ? bore(76, null, 7, 0.2)(z) : 0.92) }), m.alu),
    mesh(lathe([[101, 102], [105, 107, 0], [105, 107], [111, 107, 0.8], [111, 103, 0.8], [116, 103, 0.8], [116, 107, 0.8], [122, 107, 0.8], [122, 103, 0.8], [127, 103, 0.8], [127, 107, 0.8], [143, 107, 2.5], [152, 97, 2], [152, 64, 2.5], [168, 64, 2], [168, 46, 1.4], [159, 46, 0.8], [159, 39, 0.8], [141, 39, 0.8], [141, 71.2, 1], [107, 71.2, 1.2], [107, 94, 1.5], [77, 94, 0]], {
      seg: 160, ao: (z, r, nz, nr) => { if (r < 98 && z < 142 && (nr < -0.4 || nz < -0.4)) return bore(76, null, 95, 0.42)(z) * (r < 72 ? 0.85 : 1); if (r < 104 && r > 102 && z < 128) return 0.6; if (r < 47) return bore(168, null, 40, 0.35)(z); return 1; } }), m.aluTurned),
    mesh(lathe([[84, 94], [77.6, 94, 1], [77.6, 98]], { seg: 160 }), m.aluTurned),
    ...mount.map(([x, y]) => { const o = mesh(merge([lathe([[151.7, 9], [153.4, 9, 0.6], [153.4, 5.4, 0.5], [141, 5.4]], { seg: 40, ao: (z, r, nz, nr) => (nr < -0.5 ? 0.25 : 1) }), lathe([[152.15, 5.5], [152.15, 0.01]], { seg: 40, ao: () => 0.12 })]), m.aluTurned); o.position.set(x, y, 0); return o; }),
  );
}
export const kin = { SUN, PLA, RING, ORBIT, BOLT, Q };
export { moved };
