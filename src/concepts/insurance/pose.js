// One camera for the photograph and the live model. It always looks from the same place; moving in on a leak only shifts and
// enlarges the image, the way a camera with a sliding lens does, so the picture and the model agree at every size.
// Blender order for points: x, depth, height.
const R = Math.PI / 180;
export const HOME = { az: 30, el: 21 }, DIST = 13 / Math.tan(10 * R), HALF = 13 / DIST; // HALF: half the picture's height, per unit of distance
const T = [9.2, 3, 2.9];
export const spots = [
  { at: [9.9, 1.3, 8.95], to: [9.7, 2.2, 8.3], zoom: 1.5 },
  { at: [8.85, 1.1, 4.95], to: [10.2, 1.8, 4.7], zoom: 1.9 },
  { at: [10.5, 4.55, 0.4], to: [10.2, 3, 1.2], zoom: 2 },
  { at: [3, 1.6, -2.75], to: [2.6, 1.2, -2.4], zoom: 1.7 },
  { at: [17.2, 1.2, -0.4], to: [16, 3, -0.4], zoom: 1.4 },
];
export const wide = (w) => w > 1100;
export const rest = (w) => (wide(w) ? { x: 9.2, d: 3, z: 2.9, zoom: 1 } : { x: 7.6, d: 3, z: 3.6, zoom: 1 });
export const aim = (i, w) => ({ x: spots[i].to[0], d: spots[i].to[1], z: spots[i].to[2], zoom: spots[i].zoom * (wide(w) ? 1 : 0.86) });

// Where a point lands on the film, as slopes from the lens axis.
export function film(x, d, z, az = HOME.az, el = HOME.el) {
  const a = az * R, e = el * R, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e), px = x - T[0], py = d - T[1], pz = z - T[2];
  const depth = DIST - (px * sa * ce - py * ca * ce + pz * se);
  return [(px * ca + py * sa) / depth, (-px * sa * se + py * ca * se + pz * ce) / depth];
}
// The film on the page: pixels per slope and the offset of the lens axis from the middle of the stage.
export function frame(w, h, view, az = HOME.az, el) {
  const big = wide(w), across = big ? (26 * w / 900) * Math.max(1, 1380 / w) : Math.max(17.5, Math.min(27, w / 28), (19.6 * w) / h);
  const k = (w / across) * DIST * view.zoom, c = film(view.x, view.d, view.z, az, el);
  return { k, x: w * (big ? 0.642 : 0.5) - c[0] * k, y: h * (big ? 0.52 : 0.52) + c[1] * k - (big && view.zoom <= 1 ? Math.max(0, az - HOME.az) * R * 5.2 / DIST * k : 0) };
}
// Turned pictures: STEP radians apart, and how far down the front corner swings, so the frame can follow it.
export const STEP = 0.08;
export const land = (f, p, az, el) => { const q = film(...p, az, el); return { x: f.x + q[0] * f.k, y: f.y - q[1] * f.k }; };
